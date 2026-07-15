from fastapi import APIRouter

router = APIRouter()


@router.get("/")
def home():
    return {
        "message": "Welcome to LinkedIn AI Platform 🚀"
    }


@router.get("/health")
def health():
    return {
        "status": "healthy"
    }