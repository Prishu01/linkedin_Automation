import os
from abc import ABC, abstractmethod
from typing import Optional
from urllib.parse import quote
import httpx
from app.core.logger import logger


class BaseLinkedInClient(ABC):

    @abstractmethod
    def publish_post(self, content: str, image_url: Optional[str] = None) -> str:
        """
        Publishes a post to LinkedIn and returns a unique external post ID.
        Raises an Exception if publishing fails.
        """
        pass

    def fetch_engagement_metrics(self, post_urn: str) -> Optional[dict]:
        """
        Fetches real like/comment counts for a published post. Returns None
        (not zeros) when metrics aren't available, so callers can distinguish
        "no data yet" from "confirmed zero engagement" and leave existing
        stored metrics untouched. Overridden by clients that support it.
        """
        return None


class MockLinkedInClient(BaseLinkedInClient):

    def publish_post(self, content: str, image_url: Optional[str] = None) -> str:
        """
        Simulates publication. Logs content and checks if it contains specific tags.
        """
        logger.info("=" * 60)
        logger.info("PUBLISHING TO LINKEDIN (MOCK CLIENT)")
        logger.info(f"Content:\n{content}")
        if image_url:
            logger.info(f"Attached Image: {image_url}")
        logger.info("=" * 60)

        # Generate a mock LinkedIn post URN
        import uuid
        urn = f"urn:li:share:{uuid.uuid4().hex[:16]}"
        logger.info(f"Mock publish successful. URN: {urn}")
        return urn


class OfficialLinkedInClient(BaseLinkedInClient):
    """
    Client for the official LinkedIn Sharing API (UGC Posts).
    """

    def __init__(self, access_token: str):
        self.access_token = access_token

    def publish_post(self, content: str, image_url: Optional[str] = None) -> str:
        if not self.access_token:
            raise ValueError("LinkedIn access token is missing. Please authenticate via OAuth first.")

        author_urn = None
        access_token = self.access_token

        # Check if the token contains a pre-configured URN (format: URN|TOKEN)
        if "|" in access_token:
            parts = access_token.split("|", 1)
            author_urn = parts[0].strip()
            access_token = parts[1].strip()

            # The UGC Posts API requires urn:li:member:NUMERIC_ID format.
            # Convert urn:li:person: -> urn:li:member: if needed.
            if author_urn.startswith("urn:li:person:"):
                numeric_id = author_urn.replace("urn:li:person:", "")
                author_urn = f"urn:li:member:{numeric_id}"

            logger.info(f"Extracted pre-configured LinkedIn Member URN: {author_urn}")

        headers = {
            "Authorization": f"Bearer {access_token}",
            "X-Restli-Protocol-Version": "2.0.0",
            "Content-Type": "application/json"
        }

        # Step 1: Fetch the user's URN (Person ID)
        if not author_urn:
            # Try modern OIDC userinfo first (standard for newer LinkedIn Developer apps)
            try:
                logger.info("Fetching LinkedIn profile URN via OpenID Connect userinfo...")
                userinfo_headers = headers.copy()
                userinfo_headers["LinkedIn-Version"] = "202606"
                response = httpx.get("https://api.linkedin.com/v2/userinfo", headers=userinfo_headers, timeout=15.0)
                if response.status_code == 200:
                    profile_data = response.json()
                    person_id = profile_data.get("sub")
                    if person_id:
                        author_urn = f"urn:li:person:{person_id}"
                        logger.info(f"Retrieved OIDC userinfo author URN: {author_urn}")
                else:
                    logger.warning(f"OIDC userinfo returned status {response.status_code}: {response.text}")
            except Exception as e:
                logger.warning(f"Failed to fetch userinfo via OIDC: {e}")

            # Fallback to legacy /v2/me
            if not author_urn:
                try:
                    logger.info("Falling back to legacy LinkedIn profile URN (/v2/me)...")
                    response = httpx.get("https://api.linkedin.com/v2/me", headers=headers, timeout=15.0)
                    response.raise_for_status()
                    profile_data = response.json()
                    person_id = profile_data.get("id")
                    if not person_id:
                        raise ValueError("Could not retrieve Person ID from LinkedIn profile response.")
                    author_urn = f"urn:li:person:{person_id}"
                    logger.info(f"Retrieved legacy profile author URN: {author_urn}")
                except Exception as e:
                    logger.error(f"Failed to fetch legacy profile details: {e}")
                    raise Exception(f"LinkedIn authentication profile request failed: {str(e)}")

        media_asset_urn = None

        # Step 2: If an image is provided, upload it using the newer LinkedIn Images REST API
        if image_url:
            try:
                # Load image bytes from local static directory or HTTP fallback
                image_bytes = None
                if "/static/" in image_url:
                    filename = image_url.split("/static/")[-1]
                    from app.services.ai_service import STATIC_DIR
                    local_path = os.path.join(STATIC_DIR, filename)
                    if os.path.exists(local_path):
                        with open(local_path, "rb") as img_f:
                            image_bytes = img_f.read()
                        logger.info(f"Loaded image from local storage: {local_path}")

                if image_bytes is None:
                    logger.info(f"Downloading image from remote URL: {image_url}")
                    img_response = httpx.get(image_url, timeout=30.0)
                    img_response.raise_for_status()
                    image_bytes = img_response.content

                # Step 2a: Initialize image upload via newer REST API
                logger.info("Initializing image upload via LinkedIn Images REST API...")
                init_url = "https://api.linkedin.com/rest/images?action=initializeUpload"
                init_headers = headers.copy()
                init_headers["LinkedIn-Version"] = "202606"
                init_body = {
                    "initializeUploadRequest": {
                        "owner": author_urn
                    }
                }
                init_response = httpx.post(init_url, headers=init_headers, json=init_body, timeout=15.0)
                init_response.raise_for_status()
                init_data = init_response.json()

                upload_url = init_data["value"]["uploadUrl"]
                media_asset_urn = init_data["value"]["image"]
                logger.info(f"Initialized image upload. Asset URN: {media_asset_urn}")

                # Step 2b: Upload the raw image bytes
                logger.info("Uploading image bytes to LinkedIn...")
                upload_headers = {
                    "Authorization": f"Bearer {access_token}",
                    "Content-Type": "application/octet-stream"
                }
                upload_response = httpx.put(upload_url, headers=upload_headers, content=image_bytes, timeout=60.0)
                upload_response.raise_for_status()
                logger.info("Successfully uploaded image bytes to LinkedIn.")

            except Exception as e:
                logger.error(f"Failed to upload image to LinkedIn: {e}. Posting text-only instead.")
                media_asset_urn = None

        # Step 3: Create the Post using the new LinkedIn Posts REST API
        try:
            logger.info("Submitting post to LinkedIn...")
            posts_url = "https://api.linkedin.com/rest/posts"
            posts_headers = headers.copy()
            posts_headers["LinkedIn-Version"] = "202606"

            if media_asset_urn:
                post_body = {
                    "author": author_urn,
                    "commentary": content,
                    "visibility": "PUBLIC",
                    "distribution": {
                        "feedDistribution": "MAIN_FEED",
                        "targetEntities": [],
                        "thirdPartyDistributionChannels": []
                    },
                    "content": {
                        "media": {
                            "title": "AI Generated Banner",
                            "id": media_asset_urn
                        }
                    },
                    "lifecycleState": "PUBLISHED",
                    "isReshareDisabledByAuthor": False
                }
            else:
                post_body = {
                    "author": author_urn,
                    "commentary": content,
                    "visibility": "PUBLIC",
                    "distribution": {
                        "feedDistribution": "MAIN_FEED",
                        "targetEntities": [],
                        "thirdPartyDistributionChannels": []
                    },
                    "lifecycleState": "PUBLISHED",
                    "isReshareDisabledByAuthor": False
                }

            post_response = httpx.post(posts_url, headers=posts_headers, json=post_body, timeout=15.0)
            post_response.raise_for_status()
            # New Posts API returns the post URN in the x-restli-id response header
            post_urn = post_response.headers.get("x-restli-id") or post_response.headers.get("X-RestLi-Id", "unknown")

            logger.info(f"Post successfully published to LinkedIn! Post URN: {post_urn}")
            return post_urn

        except Exception as e:
            logger.error(f"Failed to publish post: {e}")
            if 'post_response' in locals():
                logger.error(f"LinkedIn error response: {post_response.text}")
            raise Exception(f"LinkedIn publishing failed: {str(e)}")

    def fetch_engagement_metrics(self, post_urn: str) -> Optional[dict]:
        """
        Fetches real like/comment counts for a published post via LinkedIn's
        Social Actions REST API (GET /rest/socialActions/{urn}). This endpoint
        requires the app's LinkedIn API access to include social actions —
        most apps that only have basic Sign In + Share on LinkedIn access will
        get a 403 here. In that case we log it once and return None so the
        caller leaves existing metrics alone instead of overwriting with zeros.
        """
        if not post_urn or not self.access_token:
            return None

        access_token = self.access_token
        if "|" in access_token:
            access_token = access_token.split("|", 1)[1].strip()

        headers = {
            "Authorization": f"Bearer {access_token}",
            "LinkedIn-Version": "202606",
            "X-Restli-Protocol-Version": "2.0.0",
        }

        try:
            encoded_urn = quote(post_urn, safe="")
            url = f"https://api.linkedin.com/rest/socialActions/{encoded_urn}"
            response = httpx.get(url, headers=headers, timeout=15.0)

            if response.status_code == 403:
                logger.warning(
                    f"LinkedIn Social Actions API returned 403 for '{post_urn}'. "
                    "This app's LinkedIn API access tier likely doesn't include "
                    "engagement metrics, so real like/comment sync isn't available."
                )
                return None
            if response.status_code == 404:
                logger.info(f"No social actions found yet for '{post_urn}'.")
                return None

            response.raise_for_status()
            data = response.json()

            likes = data.get("likesSummary", {}).get("totalLikes", 0)
            comments = data.get("commentsSummary", {}).get("aggregatedTotalComments", 0)
            return {"likes": likes, "comments": comments}

        except Exception as e:
            logger.warning(f"Failed to fetch LinkedIn engagement metrics for '{post_urn}': {e}")
            return None


def get_linkedin_client(access_token: Optional[str] = None) -> BaseLinkedInClient:
    """
    Dependency injection helper. Returns official client if access token is present,
    otherwise returns mock client.
    """
    if access_token:
        return OfficialLinkedInClient(access_token)
    return MockLinkedInClient()
