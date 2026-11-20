import Image from "next/image";
import Link from "next/link";
import UserForm from "@/app/components/UserForm.jsx";

export default function About() {
  return (
    <main className="">
      <h1>About</h1>
      <p>This is the About page.</p>
      <Link href="./home">Go back to Home</Link>
      <UserForm/>
    </main>
  );
}
