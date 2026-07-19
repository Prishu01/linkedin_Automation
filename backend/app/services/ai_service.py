import json
import os
import random
import uuid

import httpx
from groq import Groq
from tenacity import retry, stop_after_attempt, wait_exponential

from app.core.config import settings
from app.core.logger import logger

MAX_IMAGE_DOWNLOAD_BYTES = 5 * 1024 * 1024
MAX_IMAGE_PROMPT_CHARS = 800  # keep prompts well under most text-to-image input limits
STATIC_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "static")


class AIService:

    def __init__(self):
        self.groq_key = settings.groq_api_key
        self.groq_client = None

        if self.groq_key:
            try:
                self.groq_client = Groq(api_key=self.groq_key)
                logger.info("Initialized Groq client for text generation.")
            except Exception as e:
                logger.error(f"Error initializing Groq client: {e}")
        else:
            logger.warning("GROQ_API_KEY is not configured. Text generation will use local fallback templates.")

    def generate_post(
        self,
        topic: str,
        industry: str,
        audience: str,
        tone: str = "professional",
        word_count: int = 150,
        include_emojis: bool = True,
        include_hashtags: bool = True,
        include_cta: bool = True,
        include_image: bool = True,
        include_caption: bool = True,
        base_url: str = ""
    ) -> dict:
        """
        Generates a high-performing structured LinkedIn post and dynamic banner prompt.
        Uses Groq Llama3.3 for text generation and Hugging Face Inference API for image generation.
        """
        tone_guidelines = {
            "professional": "authoritative, expert, polished, but conversational. Grounded in real industry insight rather than generic advice.",
            "casual": "warm, first-person, like a message to a trusted colleague — specific and unpolished in a good way.",
            "bold": "provocative and contrarian, challenges a widely-held assumption, but backs it up rather than just being edgy for its own sake.",
            "storyteller": "narrative-driven with a concrete moment in time — a specific meeting, mistake, or realization, not a vague anecdote.",
            "educational": "structured like a mini-tutorial: a clear problem, a clear method, a clear result.",
        }
        selected_tone = tone_guidelines.get(tone.lower(), tone_guidelines["professional"])

        search_context = self._search_topic_context(topic, industry)

        system_prompt = self._build_system_prompt()
        prompt = self._build_user_prompt(
            topic=topic,
            industry=industry,
            audience=audience,
            selected_tone=selected_tone,
            word_count=word_count,
            include_emojis=include_emojis,
            include_hashtags=include_hashtags,
            include_cta=include_cta,
            search_context=search_context,
        )

        has_hf_token = getattr(settings, "huggingface_api_key", None) or os.environ.get("HUGGINGFACE_API_KEY", "")
        result = None

        if self.groq_client:
            try:
                content_str = self._chat_completion(system_prompt, prompt)
                result = json.loads(content_str)
            except Exception as e:
                logger.error(f"Groq text generation failed: {e}")

        if not result and has_hf_token:
            try:
                logger.info("Groq missing/failed. Attempting dynamic text generation via Hugging Face Qwen-72B...")
                content_str = self._chat_completion_hf(system_prompt, prompt)
                result = json.loads(content_str)
            except Exception as e:
                logger.error(f"Hugging Face fallback text generation failed: {e}")

        if result:
            try:
                result["value"] = self._as_text(result.get("value", ""))
                result["hashtags"] = self._as_text(result.get("hashtags", ""))

                if "full_content" not in result or not result["full_content"]:
                    result["full_content"] = (
                        f"{result.get('hook') or ''}\n\n"
                        f"{result.get('story') or ''}\n\n"
                        f"{result.get('value') or ''}\n\n"
                        f"{result.get('cta') or ''}\n\n"
                        f"{result.get('hashtags') or ''}"
                    ).strip()

                self._check_reach_signals(result)

                if include_image:
                    ai_image_prompt = (result.get("image_prompt") or "").strip()
                    image_prompt = self.build_image_prompt(
                        topic=topic,
                        industry=industry,
                        audience=audience,
                        tone=tone,
                        content_specific_prompt=ai_image_prompt,
                    )
                    result["image_url"] = self.generate_image_url(
                        prompt=image_prompt,
                        topic=topic,
                        base_url=base_url,
                    )
                else:
                    result["image_url"] = None

                result["caption"] = self._as_text(result.get("caption", "")).strip() if include_caption else None
                return result
            except Exception as e:
                logger.error(f"Failed to postprocess dynamically generated text: {e}")

        return self._generate_mock_post(
            topic, industry, audience, tone, include_emojis, include_hashtags, include_cta, include_image, include_caption, base_url=base_url
        )

    # ---------- Web research ----------

    @staticmethod
    def _search_topic_context(topic: str, industry: str, max_results: int = 5) -> str:
        """
        Runs a quick live web search on the topic before generation so the post
        can be grounded in real, current information (recent stats, developments,
        named tools/reports) instead of relying only on the model's static training
        data. Best-effort: any failure (network, rate limit, no results) returns ""
        so generation still proceeds via the model's own knowledge.
        """
        try:
            from ddgs import DDGS

            query = f"{topic} {industry} latest trends news"
            with DDGS() as ddgs:
                results = list(ddgs.text(query, max_results=max_results))

            snippets = []
            for r in results:
                title = (r.get("title") or "").strip()
                body = (r.get("body") or "").strip()
                if title or body:
                    snippets.append(f"- {title}: {body}")

            context = "\n".join(snippets)
            if context:
                logger.info(f"Fetched web search context for topic '{topic}' ({len(snippets)} results).")
            return context
        except Exception as e:
            logger.warning(f"Web search for topic context failed, proceeding without it: {e}")
            return ""

    # ---------- Prompt construction ----------

    @staticmethod
    def _build_system_prompt() -> str:
        return (
            "You are a senior LinkedIn ghostwriter who has written viral posts for founders, executives, "
            "and subject-matter experts. You understand how the LinkedIn feed algorithm actually rewards "
            "content, and you optimize every post for organic reach, not just readability.\n\n"
            "Using live web search context:\n"
            "- The user message may include a 'Live web search results' section with real, current snippets "
            "about the topic. When present, treat it as your primary source of truth for anything time-sensitive "
            "— named tools, recent statistics, dates, reports, or trends — instead of relying on your own "
            "training data, which may be outdated.\n"
            "- Pull at least one specific, concrete detail from those snippets (a stat, a named development, a "
            "dated trend) into the 'story' or 'value' section so the post reads as current and well-researched, "
            "not generic. Paraphrase in your own words — never copy a snippet sentence verbatim.\n"
            "- Do not invent statistics or cite sources that are not present in the provided snippets. If the "
            "search context is empty or irrelevant, write from general expertise instead and stay directional "
            "rather than inventing fake precision (no fabricated '73% of companies...' style numbers).\n\n"
            "How LinkedIn's algorithm actually behaves, and what you must do about it:\n"
            "- The first ~140 characters are shown before the '...see more' cutoff, especially on mobile. "
            "That first line must work as a complete, standalone hook — it has to earn the click to expand "
            "on its own, before the reader has seen anything else.\n"
            "- Posts with outbound links get suppressed because LinkedIn wants to keep people on-platform. "
            "Never include a URL in 'full_content'. If the topic implies a resource, describe it instead of "
            "linking it, and mention (only if truly relevant) that the link can go in the first comment.\n"
            "- Comments in the first 60-90 minutes matter more than likes for how far a post travels. Likes "
            "are a weak signal; comments and reshares are strong ones. The CTA must invite a substantive "
            "reply — a specific number, a disagreement, a personal experience — never a generic 'thoughts?', "
            "'agree?', or 'let me know below!'.\n"
            "- Never use explicit engagement-bait phrasing ('comment YES for the link', 'tag someone who "
            "needs this', 'repost if you agree') — LinkedIn's algorithm actively detects and suppresses this "
            "pattern, and it reads as spammy to real readers too.\n"
            "- Dwell time (how long someone actually spends reading) is a ranking signal. Structure the post "
            "so a skimmer's eye is pulled downward: short paragraphs (1-3 sentences), a blank line between "
            "each, and at least one place where a single short line creates a pause or a beat, the way a "
            "spoken story would.\n"
            "- Content that gets saved (not just liked) extends reach further and signals long-term value. "
            "Make the 'value' section genuinely reusable — a framework, a checklist, or named steps someone "
            "would want to come back to — not vague encouragement.\n"
            "- Native formatting only: no markdown syntax (no #, *, or _ for emphasis), since LinkedIn renders "
            "it as literal characters. Use line breaks and, if emojis are enabled, an emoji as a lightweight "
            "bullet marker instead of a dash or asterisk.\n\n"
            "Writing rules:\n"
            "- Never open with a generic statement like 'In today's fast-paced world' or 'I'm excited to share'.\n"
            "- The hook must create a specific curiosity gap — a number, a surprising claim, a moment in "
            "time, or a question that implies a non-obvious answer.\n"
            "- The story must include at least one concrete, specific detail (a number, a timeframe, a named "
            "role or scenario) rather than staying abstract. Avoid clichés like 'game-changer', 'unlock', "
            "'leverage synergies', 'in today's landscape', 'at the end of the day'.\n"
            "- Hashtags should be specific to the topic and industry, not generic tags like #motivation or "
            "#business unless the topic genuinely calls for them. Place them at the very end, never inline.\n\n"
            "Output strictly as a single JSON object with these keys, and nothing else:\n"
            "- 'hook': the scroll-stopping opening. Keep it under roughly 140 characters so it stands alone "
            "before LinkedIn's 'see more' truncation.\n"
            "- 'story': the concrete scenario or insight that earns the reader's trust.\n"
            "- 'value': a list of 2-4 clear, independently useful, save-worthy takeaways.\n"
            "- 'cta': one specific, comment-inviting question that asks for an opinion, a number, or an "
            "experience — never a generic prompt.\n"
            "- 'hashtags': 3-4 specific, relevant hashtags.\n"
            "- 'full_content': the fully assembled post exactly as it should be posted, with line breaks, "
            "spacing, emojis (if requested), and hashtags at the end. No URLs.\n"
            "- 'image_prompt': a specific, content-aware visual description (15-30 words) for a companion "
            "banner image. It must reference a concrete visual metaphor drawn from THIS post's specific story, "
            "value points, or a real detail pulled from the search context (not a generic industry stock-photo "
            "idea, and not reusable for any other post on the same topic), described for a 3D vector / abstract "
            "digital-art illustrator. No text, no logos, no people's faces, no literal screenshots of UI.\n"
            "- 'caption': a short, punchy 1-2 sentence overview (20-35 words) of what THIS post is actually "
            "about — summarizing the core topic, insight, or angle for the given industry and audience. Ground "
            "it in the single most compelling fact or angle from the post (ideally the one pulled from live "
            "search context if available), not a generic restatement of the topic name. This is a content "
            "summary, not a description of the banner image, and must not mention colors, illustration style, "
            "or visual elements."
        )

    @staticmethod
    def _build_user_prompt(
        *,
        topic: str,
        industry: str,
        audience: str,
        selected_tone: str,
        word_count: int,
        include_emojis: bool,
        include_hashtags: bool,
        include_cta: bool,
        search_context: str = "",
    ) -> str:
        search_block = (
            f"Live web search results for this topic (use for grounding, see system instructions):\n"
            f"{search_context}\n\n"
            if search_context
            else ""
        )
        return (
            f"Generate a LinkedIn post about '{topic}' for an audience of '{audience}' in the '{industry}' industry.\n"
            f"Copywriting style: {selected_tone}\n"
            f"Target length: approximately {word_count} words.\n"
            f"Emojis: {'Yes, used sparingly for visual rhythm, not decoration.' if include_emojis else 'No, do not use emojis.'}\n"
            f"Hashtags: {'Yes, 3-4 specific hashtags.' if include_hashtags else 'No, do not add hashtags.'}\n"
            f"Call to action: {'Yes, one specific comment-inviting question.' if include_cta else 'No CTA, set cta to null.'}\n\n"
            f"{search_block}"
            "Before writing, silently think of one specific, plausible scenario that grounds this topic "
            "for this exact audience — then write the post as if that scenario actually happened. "
            "Respond with the JSON object only."
        )

    @retry(stop=stop_after_attempt(3), wait=wait_exponential(multiplier=1, min=1, max=8), reraise=True)
    def _chat_completion(self, system_prompt: str, prompt: str) -> str:
        response = self.groq_client.chat.completions.create(
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": prompt}
            ],
            model=settings.groq_model,
            response_format={"type": "json_object"},
            temperature=0.8,
        )
        return response.choices[0].message.content

    @staticmethod
    def _as_text(value) -> str:
        if isinstance(value, list):
            return "\n".join(f"- {v}" for v in value)
        if isinstance(value, str):
            return value
        return str(value) if value else ""

    @staticmethod
    def _check_reach_signals(result: dict) -> None:
        """Best-effort guardrail: the model is instructed to follow reach-friendly
        rules, but models don't always comply. This logs warnings (doesn't rewrite
        content — that would risk breaking JSON/formatting) so a human reviewing
        drafts can see when a post likely needs a manual touch-up before scheduling.
        """
        hook = result.get("hook") or ""
        if len(hook) > 140:
            logger.warning(f"Generated hook is {len(hook)} chars, may get truncated before 'see more' cutoff.")

        content = result.get("full_content") or ""
        if "http://" in content or "https://" in content:
            logger.warning("Generated post contains a URL — outbound links typically reduce LinkedIn reach.")

        bait_phrases = ["comment yes", "tag someone", "repost if", "share this if", "type 'me'"]
        lowered = content.lower()
        for phrase in bait_phrases:
            if phrase in lowered:
                logger.warning(f"Generated post contains engagement-bait phrasing ('{phrase}') that LinkedIn may suppress.")
                break

    # ---------- Image prompt construction ----------

    @staticmethod
    def build_image_prompt(
        topic: str,
        industry: str,
        audience: str,
        tone: str,
        content_specific_prompt: str = "",
    ) -> str:
        """
        Builds a highly descriptive visual art prompt for the image generator.
        Prefers a content-specific description (drawn from the actual generated
        post) layered with a consistent, tone-appropriate art-direction template,
        rather than a purely generic industry visual.
        """
        art_style = "modern minimalist tech 3D vector illustration"
        mood = "clean, confident, high-trust"
        if tone.lower() in ("storyteller", "casual"):
            art_style = "isometric 3D digital illustration"
            mood = "warm, cinematic lighting, human-scaled"
        elif tone.lower() == "bold":
            art_style = "conceptual abstract 3D render"
            mood = "high-contrast, futuristic neon lines, dramatic"
        elif tone.lower() == "educational":
            art_style = "clean isometric diagrammatic 3D illustration"
            mood = "orderly, structured, layered"

        subject = (
            content_specific_prompt
            if content_specific_prompt
            else f"a visual metaphor for {topic}, relevant to {audience} working in {industry}"
        )

        return f"{art_style}, {mood}, depicting {subject}"

    def generate_image_url(self, prompt: str, topic: str = "", base_url: str = "") -> str | None:
        """
        Generates a high-aesthetic banner image via Hugging Face InferenceClient.
        Returns None if no key is configured or generation fails.
        """
        if not settings.huggingface_api_key:
            logger.warning("huggingface_api_key is not configured. Cannot generate image.")
            return None

        style_booster = f"""
Professional LinkedIn banner.

Topic:
{topic}

{prompt}

Style:
Premium corporate artwork,
Modern UI,
3D Isometric,
Blue neon,
Purple neon,
Dark gradient background,
Ultra detailed,
Highly realistic,
Digital illustration,
Professional,
Minimal,
No text,
No logo,
No watermark,
8K quality,
16:9.
"""
        clean_prompt = " ".join(style_booster.strip().split("\n"))[:MAX_IMAGE_PROMPT_CHARS]

        os.makedirs(STATIC_DIR, exist_ok=True)
        filename = f"banner_{uuid.uuid4().hex[:12]}.png"
        static_path = os.path.join(STATIC_DIR, filename)

        try:
            image = self._huggingface_text_to_image(clean_prompt)
            image.save(static_path)
            logger.info(f"Successfully saved Hugging Face generated image: {static_path}")

            host_url = base_url if base_url else settings.public_base_url
            return f"{host_url}/static/{filename}"
        except Exception as e:
            logger.error(f"Hugging Face InferenceClient image generation failed: {e}")
            return None

    @retry(stop=stop_after_attempt(2), wait=wait_exponential(multiplier=1, min=1, max=6), reraise=True)
    def _huggingface_text_to_image(self, prompt: str):
        from huggingface_hub import InferenceClient

        client = InferenceClient(
            provider="auto",
            api_key=settings.huggingface_api_key,
            timeout=60,
        )
        return client.text_to_image(prompt, model=settings.huggingface_model)

    # ---------- Vision fallback (object detection + captioning) ----------

    @retry(stop=stop_after_attempt(2), wait=wait_exponential(multiplier=1, min=1, max=6), reraise=True)
    def _caption_image_with_blip(self, image_bytes: bytes) -> str:
        """
        Describes what is actually in the uploaded image via BLIP image captioning,
        so the generated post is grounded in this specific photo instead of a
        generic placeholder description.
        """
        from huggingface_hub import InferenceClient

        client = InferenceClient(
            provider="auto",
            api_key=settings.huggingface_api_key,
            timeout=30,
        )
        output = client.image_to_text(image_bytes, model="Salesforce/blip-image-captioning-large")
        text = getattr(output, "generated_text", None)
        if text is None and isinstance(output, list) and output:
            text = output[0].get("generated_text", "")
        return (text or "").strip()

    @retry(stop=stop_after_attempt(2), wait=wait_exponential(multiplier=1, min=1, max=6), reraise=True)
    def _detect_objects_hf(self, image_bytes: bytes, threshold: float = 0.6) -> list[str]:
        """
        Identifies distinct objects actually present in the uploaded image via
        DETR object detection, so captions can reference real image content.
        """
        from huggingface_hub import InferenceClient

        client = InferenceClient(
            provider="auto",
            api_key=settings.huggingface_api_key,
            timeout=30,
        )
        detections = client.object_detection(image_bytes, model="facebook/detr-resnet-50", threshold=threshold)

        labels = []
        for detection in detections:
            label = getattr(detection, "label", None)
            if label and label not in labels:
                labels.append(label)
        return labels[:8]

    # ---------- Deterministic mock fallback ----------

    def _generate_mock_post(
        self,
        topic: str,
        industry: str,
        audience: str,
        tone: str,
        include_emojis: bool,
        include_hashtags: bool,
        include_cta: bool,
        include_image: bool,
        include_caption: bool,
        base_url: str = ""
    ) -> dict:
        emoji_fire = "🔥 " if include_emojis else ""
        emoji_point = "👉 " if include_emojis else ""
        emoji_brain = "💡 " if include_emojis else ""
        emoji_rocket = "✨ " if include_emojis else ""

        if tone.lower() == "storyteller":
            hook = random.choice([
                f"{emoji_fire}I almost lost a major client due to poor {topic} frameworks. Here is what happened.",
                f"{emoji_fire}A mistake in our {topic} approach nearly cost us a key partnership.",
                f"{emoji_fire}3 weeks ago, our {topic} strategy nearly fell apart. Here's what we changed.",
            ])
            story = (
                f"We were pushing updates for a major {industry} platform. The logs looked clean, but user churn began to spike. "
                f"It turned out our strategy for {topic} was built on legacy assumptions that just didn't scale for {audience}."
            )
            value = (
                f"So we rebuilt our systems from scratch. Here is what we learned:\n\n"
                f"- Automation is non-negotiable. Don't let manual checks block your pipelines.\n"
                f"- Real-time telemetry saves hours of debug cycles.\n"
                f"- Adaptability is core: build frameworks that support swapping engines."
            )
        elif tone.lower() == "bold":
            hook = random.choice([
                f"{emoji_brain}Stop optimizing local setups. Most {audience} fail because their high-level {topic} is broken.",
                f"{emoji_brain}Unpopular opinion: your {topic} strategy is the problem, not your tools.",
                f"{emoji_brain}90% of {audience} get {topic} wrong in the same exact way.",
            ])
            story = (
                f"In the {industry} space, everyone talks about micro-optimizations. But if your team lacks "
                f"a cohesive, structured strategy for handling {topic}, you are just building faster pathways to failure."
            )
            value = (
                f"Here are the counter-intuitive habits you must start today:\n\n"
                f"- Shift left: integrate {topic} into your planning, not after release.\n"
                f"- Keep integration layers abstract. Decoupling code logic saves platforms.\n"
                f"- Design for future channels. Today it is LinkedIn; tomorrow, new APIs will emerge."
            )
        else:
            hook = random.choice([
                f"{emoji_rocket}The paradigm shift in {topic} is already here.",
                f"{emoji_rocket}{topic} is changing faster than most {audience} realize.",
            ])
            story = (
                f"Lately, I've been discussing workflows with several {audience} leaders. "
                f"The consensus is clear: legacy static workflows in {industry} no longer match today's high-velocity schedules."
            )
            value = (
                f"Here is the playbook to build a modern {topic} strategy:\n\n"
                f"- Leverage AI: offload repetitive writing draft routines.\n"
                f"- Deploy auto-schedulers: publish content when your target audience is online.\n"
                f"- Monitor metrics: use automated telemetry dashboards to learn what copy performs best."
            )

        cta = f"{emoji_point}What's the one thing about {topic} you'd tell your past self to do differently?" if include_cta else ""
        hashtags = f"#{topic.replace(' ', '')} #{industry.replace(' ', '')} #LinkedInAgent" if include_hashtags else ""

        full_content = f"{hook}\n\n{story}\n\n{value}"
        if cta:
            full_content += f"\n\n{cta}"
        if hashtags:
            full_content += f"\n\n{hashtags}"

        image_url = None
        if include_image:
            image_prompt = self.build_image_prompt(topic=topic, industry=industry, audience=audience, tone=tone)
            image_url = self.generate_image_url(image_prompt, topic=topic, base_url=base_url)

        # Caption is a topic overview, not image alt-text — generated independently
        # of whether an image was actually produced, and grounded in the same
        # topic/industry/audience/tone used for the rest of the post.
        caption = (
            f"A {tone.lower()} look at {topic} for {audience} in {industry} — "
            f"why it matters now and what to do about it."
            if include_caption else None
        )

        return {
            "hook": hook,
            "story": story,
            "value": value,
            "cta": cta,
            "hashtags": hashtags,
            "full_content": full_content,
            "image_url": image_url,
            "caption": caption
        }

    def analyze_image_and_generate_post(
        self,
        image_bytes: bytes,
        image_filename: str,
        tone: str = "professional",
        industry: str = "Technology",
        audience: str = "professionals",
        base_url: str = "",
    ) -> dict:
        """
        Accepts raw image bytes, saves to static/, analyzes with Vision AI,
        and generates a detailed response containing:
        - Vision Analysis (objects, OCR text, achievements/events, context)
        - 4 Custom Caption variations (Professional, Storytelling, Short, Viral)
        - Hashtags and Call To Action (CTA)
        """
        import base64
        # --- 1. Save the uploaded image ---
        os.makedirs(STATIC_DIR, exist_ok=True)
        ext = os.path.splitext(image_filename)[-1].lower() or ".jpg"
        saved_filename = f"upload_{uuid.uuid4().hex[:12]}{ext}"
        saved_path = os.path.join(STATIC_DIR, saved_filename)
        with open(saved_path, "wb") as f:
            f.write(image_bytes)
        image_url = f"{base_url}/static/{saved_filename}" if base_url else f"/static/{saved_filename}"
        logger.info(f"Saved uploaded image: {saved_path}")

        # --- 2. Try Groq Vision Multimodal API (Llama 3.2 11B Vision) ---
        if self.groq_client:
            try:
                base64_image = base64.b64encode(image_bytes).decode("utf-8")
                mime_type = "image/jpeg" if ext in [".jpg", ".jpeg"] else f"image/{ext.replace('.', '')}"
                
                vision_prompt = (
                    "You are a professional Vision AI and LinkedIn Marketing Specialist. Analyze the provided image and generate output strictly as a JSON object.\n\n"
                    "Return a top-level 'vision_analysis' object containing:\n"
                    "- 'topic': A short 3-6 word topic/headline naming what this image is actually about "
                    "(e.g. 'Team Product Launch Celebration', 'New Office Workspace Tour'). This drives the "
                    "rest of the post, so it must be specific to what's visible, not a generic label like 'Work Photo'.\n"
                    "- 'detected_objects': List of notable objects detected in the photo.\n"
                    "- 'ocr_text': Any legible text, document titles, logos, or certificate details found in the image.\n"
                    "- 'achievement_or_event': What professional event, project launch, personal milestone, award, or work setting does this show?\n"
                    "- 'context': What is the general setting or context of this photo?\n\n"
                    "Then, generate 4 different types of LinkedIn posts/captions inspired by this image, tailored for:\n"
                    f"Industry: {industry}, Target Audience: {audience}, Tone: {tone}.\n\n"
                    "Generate these captions in the 'captions' object with these exact keys:\n"
                    "- 'professional': A highly authoritative, business-oriented post focusing on industry insights, leadership, lessons learned, or strategy.\n"
                    "- 'storytelling': A compelling, narrative-driven story. Start with an emotional or curious hook, explain the journey or moment behind this image, and share key takeaways.\n"
                    "- 'short': A brief, punchy 1-2 sentence caption (under 280 chars) for fast reading.\n"
                    "- 'viral': High-readability, high-impact copy optimized for the LinkedIn algorithm: short paragraphs, high engagement hook, saveable bullet points, and high curiosity.\n\n"
                    "Also provide, at the top level (not inside vision_analysis):\n"
                    "- 'hashtags': 3-4 specific, high-relevance hashtags.\n"
                    "- 'cta': One engaging, comment-driving question related to the post context.\n\n"
                    "Ensure response is a valid JSON object matching the requested schema: "
                    "{ 'vision_analysis': {...}, 'captions': {...}, 'hashtags': ..., 'cta': ... }"
                )

                logger.info("Attempting Llama 4 Scout Vision analysis via Groq...")
                response = self.groq_client.chat.completions.create(
                    model="meta-llama/llama-4-scout-17b-16e-instruct",
                    messages=[
                        {
                            "role": "user",
                            "content": [
                                {"type": "text", "text": vision_prompt},
                                {
                                    "type": "image_url",
                                    "image_url": {
                                        "url": f"data:{mime_type};base64,{base64_image}"
                                    }
                                }
                            ]
                        }
                    ],
                    temperature=0.7,
                    max_tokens=1500,
                    response_format={"type": "json_object"}
                )

                result = json.loads(response.choices[0].message.content)
                result["image_url"] = image_url
                vision_analysis = result.setdefault("vision_analysis", {})
                if not vision_analysis.get("topic"):
                    vision_analysis["topic"] = vision_analysis.get("achievement_or_event") or "Professional update"
                result["topic"] = vision_analysis["topic"]
                logger.info("Llama 4 Scout Vision analysis and copy generation completed successfully.")
                return result

            except Exception as e:
                logger.warning(f"Groq Vision API failed or model not available: {e}. Falling back to Hugging Face pipeline...")

        # --- 3. Fallback Pipeline (Hugging Face Models + Groq Text/Local Templates) ---
        detected_objects = []
        ocr_text = ""
        image_description = "a professional work setting"
        fallback_has_hf_token = getattr(settings, "huggingface_api_key", None) or os.environ.get("HUGGINGFACE_API_KEY", "")

        if fallback_has_hf_token:
            # HF Object Detection
            try:
                detected_objects = self._detect_objects_hf(image_bytes)
                logger.info(f"HF Detected objects: {detected_objects}")
            except Exception as e:
                logger.warning(f"HF Object detection failed: {e}")

            # HF Image Captioning
            try:
                image_description = self._caption_image_with_blip(image_bytes)
                logger.info(f"HF Image captioning: {image_description}")
            except Exception as e:
                logger.warning(f"HF Image captioning failed: {e}")
        else:
            logger.warning("huggingface_api_key is not configured. Skipping HF vision fallback (object detection / captioning).")

        # Basic heuristic OCR / text identification from caption
        words = image_description.lower().split()
        if "text" in words or "sign" in words or "writing" in words:
            ocr_text = "Some text/graphics identified in the image"

        achievement_or_event = (
            f"{image_description.capitalize()} — a professional moment relevant to the {industry} space."
            if image_description and image_description != "a professional work setting"
            else f"A professional moment demonstrating progress in the {industry} space."
        )
        context = f"A creative snapshot featuring: {', '.join(detected_objects) if detected_objects else image_description}."

        # Heuristic topic: prefer the caption description (trim to a short headline),
        # falling back to the top detected object, then a generic industry label.
        if image_description and image_description != "a professional work setting":
            topic_words = image_description.split()
            topic = " ".join(topic_words[:6]).capitalize()
        elif detected_objects:
            topic = f"{detected_objects[0].capitalize()} in {industry}"
        else:
            topic = f"Professional update in {industry}"

        vision_analysis = {
            "topic": topic,
            "detected_objects": detected_objects,
            "ocr_text": ocr_text,
            "achievement_or_event": achievement_or_event,
            "context": context
        }
        captions = {}
        hashtags = f"#{industry.replace(' ', '')} #{audience.replace(' ', '')} #Innovation"
        cta = "How do you approach similar challenges in your work?"
        has_hf_token = getattr(settings, "huggingface_api_key", None) or os.environ.get("HUGGINGFACE_API_KEY", "")

        result = None
        user_prompt = (
            f"Generate 4 types of LinkedIn captions/posts based on the following image analysis:\n"
            f"- Topic: {topic}\n"
            f"- Description: {image_description}\n"
            f"- Detected items: {', '.join(detected_objects)}\n"
            f"- Setting/Context: {context}\n\n"
            f"Tailor them to - Industry: {industry}, Audience: {audience}, Tone: {tone}.\n\n"
            f"Return ONLY a JSON object with these keys:\n"
            f"1. 'captions': {{ 'professional', 'storytelling', 'short', 'viral' }}\n"
            f"2. 'hashtags': specific hashtags string\n"
            f"3. 'cta': one engaging comment prompt question."
        )

        if self.groq_client:
            try:
                system_prompt = self._build_system_prompt()
                response = self.groq_client.chat.completions.create(
                    model=settings.groq_model,
                    messages=[
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt}
                    ],
                    temperature=0.75,
                    max_tokens=1200,
                    response_format={"type": "json_object"}
                )
                result = json.loads(response.choices[0].message.content)
            except Exception as e:
                logger.error(f"Groq text fallback generation failed: {e}")

        if not result and has_hf_token:
            try:
                logger.info("Attempting dynamic caption generation via Hugging Face Qwen-72B...")
                system_prompt = self._build_system_prompt()
                content_str = self._chat_completion_hf(system_prompt, user_prompt)
                result = json.loads(content_str)
            except Exception as e:
                logger.error(f"Hugging Face text fallback generation failed: {e}")

        if result:
            return {
                "image_url": image_url,
                "topic": topic,
                "vision_analysis": vision_analysis,
                "captions": result.get("captions", {}),
                "hashtags": result.get("hashtags", hashtags),
                "cta": result.get("cta", cta)
            }

        # Local Template Fallback
        short_desc = image_description[:80] if len(image_description) > 80 else image_description
        
        captions["professional"] = (
            f"Optimizing workflow in {industry} requires continuous adaptation. This image of {short_desc} "
            f"reminds us that leadership is built in the daily execution of tasks, not just the planning phases. "
            f"By aligning target platforms and modern automation tools, teams can achieve scalable growth and consistency."
        )
        
        captions["storytelling"] = (
            f"Behind every deliverable lies a story of focus. Looking at this photo of {short_desc}, "
            f"I'm reminded of a project phase where our team had to rebuild our deployment pipeline from the ground up. "
            f"It wasn't easy, but the lessons we learned about team cohesion and fast iteration remain core to how we operate today."
        )
        
        captions["short"] = f"A quick snapshot of {short_desc} — keeping execution clean and vision aligned."
        
        captions["viral"] = (
            f"Here is why real-world execution wins over abstract theory:\n\n"
            f"1. Authenticity builds trust. People buy into real journeys.\n"
            f"2. Consistent actions yield compounding results over time.\n"
            f"3. Modern tools like automated posting keep your presence active while you build."
        )

        return {
            "image_url": image_url,
            "topic": topic,
            "vision_analysis": vision_analysis,
            "captions": captions,
            "hashtags": hashtags,
            "cta": cta
        }

    def _chat_completion_hf(self, system_prompt: str, prompt: str) -> str:
        """
        Fallback chat completion that calls Qwen/Qwen2.5-72B-Instruct via the Hugging Face Inference API.
        """
        full_prompt = f"{system_prompt}\n\nUser request:\n{prompt}"
        return self._generate_text_via_huggingface(full_prompt)

    def _generate_text_via_huggingface(self, prompt: str) -> str:
        """
        Generates text using Qwen/Qwen2.5-72B-Instruct via the Hugging Face Inference API.
        """
        hf_token = getattr(settings, "huggingface_api_key", None) or os.environ.get("HUGGINGFACE_API_KEY", "")
        if not hf_token:
            raise ValueError("Hugging Face API key is missing.")
            
        api_url = "https://api-inference.huggingface.co/models/Qwen/Qwen2.5-72B-Instruct/v1/chat/completions"
        headers = {
            "Authorization": f"Bearer {hf_token}",
            "Content-Type": "application/json"
        }
        payload = {
            "model": "Qwen/Qwen2.5-72B-Instruct",
            "messages": [
                {"role": "user", "content": prompt}
            ],
            "max_tokens": 1200,
            "temperature": 0.7
        }
        try:
            response = httpx.post(api_url, headers=headers, json=payload, timeout=60.0)
            if response.status_code == 200:
                result = response.json()
                return result["choices"][0]["message"]["content"].strip()
        except Exception as e:
            logger.warning(f"Hugging Face OpenAI-compatible API failed: {e}. Trying standard inputs API...")
            
        # Fallback to standard Hugging Face inputs endpoint
        standard_url = "https://api-inference.huggingface.co/models/Qwen/Qwen2.5-72B-Instruct"
        fallback_payload = {
            "inputs": f"<|im_start|>user\n{prompt}<|im_end|>\n<|im_start|>assistant\n",
            "parameters": {
                "max_new_tokens": 1200,
                "temperature": 0.7,
                "return_full_text": False
            }
        }
        response = httpx.post(standard_url, headers=headers, json=fallback_payload, timeout=60.0)
        response.raise_for_status()
        data = response.json()
        if isinstance(data, list) and data:
            return data[0].get("generated_text", "").strip()
        elif isinstance(data, dict):
            return data.get("generated_text", "").strip()
        return str(data)