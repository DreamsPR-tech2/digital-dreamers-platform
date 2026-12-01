'use client';
/* The Big 5 page is now part of My class (/class/), Nov 30. Kept as a redirect for old links and bookmarks. */
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Page() {
  const router = useRouter();
  useEffect(() => { router.replace('/class/'); }, [router]);
  return <p className="empty">The Big 5 is now on the My class page…</p>;
}
