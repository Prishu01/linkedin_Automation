from fastapi import APIRouter, Depends, HTTPException, status, Request, UploadFile, File, Form
from app.core.security import get_current_user
from app.models.user import User
from app.schemas.post import PostGenerateRequest
from app.core.logger import logger
import traceback
from app.services.ai_service import AIService

router = APIRouter(
    prefix="/generate-post",
    tags=["AI Generator"]
)


@router.post("")
def generate_post(
    payload: PostGenerateRequest,
    request: Request,
    current_user: User = Depends(get_current_user)
):
    """
    Generate post content (Hook, Story, Value, CTA, Hashtags, and optional banner image).
    """
    ai_service = AIService()
    try:
        # Resolve request host/port dynamically to avoid localhost vs 127.0.0.1 resolution blocks
        base_url = str(request.base_url).rstrip("/")
        
        content_data = ai_service.generate_post(
            topic=payload.topic,
            industry=payload.industry,
            audience=payload.audience,
            tone=payload.tone,
            word_count=payload.word_count,
            include_emojis=payload.include_emojis,
            include_hashtags=payload.include_hashtags,
            include_cta=payload.include_cta,
            include_image=payload.include_image,
            include_caption=payload.include_caption,
            base_url=base_url
        )
        return content_data
    except Exception as e:
        logger.error(f"AI Content Generator failed: {str(e)}")
        logger.error(traceback.format_exc())
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"AI Content Generator failed: {str(e)}"
        )


@router.post("/analyze-image")
async def analyze_image(
    request: Request,
    image: UploadFile = File(...),
    tone: str = Form("professional"),
    industry: str = Form("Technology"),
    audience: str = Form("professionals"),
    current_user: User = Depends(get_current_user)
):
    """
    Accept a user-uploaded image, analyze it with BLIP, and generate a full LinkedIn post
    (hook, story, value, CTA, hashtags, caption) inspired by the image content.
    """
    # Validate file type
    allowed_types = {"image/jpeg", "image/png", "image/webp", "image/gif"}
    if image.content_type not in allowed_types:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported image type '{image.content_type}'. Please upload JPEG, PNG, WebP, or GIF."
        )

    # Read image bytes (limit to 10 MB)
    MAX_BYTES = 10 * 1024 * 1024
    image_bytes = await image.read()
    if not image_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded image is empty."
        )
    if len(image_bytes) > MAX_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Image file too large. Maximum allowed size is 10 MB."
        )

    ai_service = AIService()
    base_url = str(request.base_url).rstrip("/")
    try:
        result = ai_service.analyze_image_and_generate_post(
            image_bytes=image_bytes,
            image_filename=image.filename or "upload.jpg",
            tone=tone,
            industry=industry,
            audience=audience,
            base_url=base_url,
        )
        return result
    except Exception as e:
        logger.error(f"Image analysis failed: {str(e)}")
        logger.error(traceback.format_exc())
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Image analysis and post generation failed: {str(e)}"
        )
