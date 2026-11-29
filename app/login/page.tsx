/*
Author: Rupinder Kaur
Date: November 28, 2026
This file defines the staff sign-in page.
It receives no page props.
It loads the LoginForm component inside the shared site layout.
It displays the sign-in form when a visitor opens /login.
*/

import LoginForm from "@/components/LoginForm";

// Show the sign-in form at the /login route.
export default function LoginPage() {
  return <LoginForm />;
}