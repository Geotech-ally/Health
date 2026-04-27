from django.contrib.auth import get_user_model
from django.test import TestCase


class UsersSmokeTest(TestCase):
    def test_user_properties_are_derived_from_model_state(self):
        user = get_user_model().objects.create_user(
            username="dr-ada",
            password="StrongPass123!",
            first_name="Ada",
            last_name="Lovelace",
            role="Doctor",
            department="Cardiology",
        )

        self.assertEqual(user.name, "Ada Lovelace")
        self.assertEqual(user.status, "Active")
        self.assertEqual(user.dept, "Cardiology")
