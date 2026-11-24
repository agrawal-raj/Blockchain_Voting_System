from django.core.mail import send_mail
from django.conf import settings


class EmailService:

    @staticmethod
    def send_otp(email, first_name, otp):

        subject = "OTP Verification - Blockchain Voting System"

        message = f"""
Hello {first_name},

Welcome to Blockchain Voting System.

Your OTP is:

{otp}

This OTP is valid for 10 minutes.

Do not share this OTP with anyone.

Regards,
Blockchain Voting System
"""

        send_mail(
            subject,
            message,
            settings.DEFAULT_FROM_EMAIL,
            [email],
            fail_silently=False,
        )

    @staticmethod
    def send_voter_activation_email(
        email,
        first_name,
        election_title,
        activation_url,
        expires_hours=24,
    ):
        subject = "Activate Your Voter Account - Blockchain Voting System"

        message = f"""
Hello {first_name},

Your voter registration for "{election_title}" has been verified successfully.

Activate your voter account using the secure link below:
{activation_url}

This link is valid for {expires_hours} hours and can be used only once.
If you did not submit this voter registration, you can ignore this email.

Do not share this activation link with anyone.

Regards,
Blockchain Voting System
"""

        send_mail(
            subject,
            message,
            settings.DEFAULT_FROM_EMAIL,
            [email],
            fail_silently=False,
        )
