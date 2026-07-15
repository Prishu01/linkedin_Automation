from typing import Optional
from app.core.logger import logger


class NotificationService:

    @staticmethod
    def send_email(to_email: str, subject: str, body: str) -> None:
        """
        Sends an email. Currently logs to standard output for demonstration,
        but contains standard SMTP setup blocks.
        """
        logger.info(f"--- Sending Email Notification to {to_email} ---")
        logger.info(f"Subject: {subject}")
        logger.info(f"Body Summary:\n{body}")
        logger.info("-----------------------------------------------")

        # Ready for SMTP hookup:
        # import smtplib
        # from email.mime.text import MIMEText
        # msg = MIMEText(body)
        # msg['Subject'] = subject
        # msg['From'] = 'no-reply@linkedin-ai.com'
        # msg['To'] = to_email
        # with smtplib.SMTP('localhost') as s:
        #     s.send_message(msg)

    def notify_post_published(self, user_email: str, post_title: str, post_id: int) -> None:
        subject = f"🚀 Post Published Successfully: {post_title}"
        body = (
            f"Hi there,\n\n"
            f"Your scheduled post '{post_title}' (ID: {post_id}) has been successfully published to LinkedIn.\n\n"
            f"Check your dashboard to view performance analytics."
        )
        self.send_email(user_email, subject, body)

    def notify_post_failed(self, user_email: str, post_title: str, post_id: int, error_msg: str) -> None:
        subject = f"⚠️ Action Required: Post Publishing Failed"
        body = (
            f"Hi there,\n\n"
            f"We tried to publish your scheduled post '{post_title}' (ID: {post_id}), but it failed.\n\n"
            f"Error details:\n{error_msg}\n\n"
            f"Please visit your dashboard to review and retry the post."
        )
        self.send_email(user_email, subject, body)

    def notify_generation_completed(self, user_email: str, topic: str) -> None:
        subject = f"💡 AI Post Generated for '{topic}'"
        body = (
            f"Hi there,\n\n"
            f"Your AI-generated post about '{topic}' has been successfully created and saved as a draft.\n\n"
            f"Log in to schedule or edit it before publishing."
        )
        self.send_email(user_email, subject, body)
