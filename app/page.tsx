import type { Metadata } from "next";
import { currentUser } from '@clerk/nextjs/server';
import { getUserRole } from '@/lib/auth/role-helpers';
import { redirect } from 'next/navigation';

import About from "@/components/About";
import HeroSection from "@/components/HeroSection";
import TeamSection from "@/components/TeamSection";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import ContactComponent from "@/components/Contact";
import WhyChooseUs from "@/components/WhyChooseUs";
import ServicesSection from "@/components/ServicesSection";
import AppTabBar from "@/components/AppTabBar";
import { getAllPlatformServices } from "@/lib/firebase/services";
import type { PlatformService } from "@/types/service";

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

const businessInfo = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Borkin Industries',
  url: 'https://borkinindustries.com/',
  logo: 'https://borkinindustries.com/logo.png',
  telephone: '+1-352-340-3659',
  email: 'borkinindustries@gmail.com',
};

// If the database is slow or unreachable the page still loads, and the
// services section fetches the list in the browser as before.
async function loadServices(): Promise<PlatformService[] | undefined> {
  try {
    const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), 3000));
    const services = await Promise.race([getAllPlatformServices(), timeout]);
    return services.length ? JSON.parse(JSON.stringify(services)) : undefined;
  } catch {
    return undefined;
  }
}

export default async function Home() {
  const user = await currentUser();
  const role = getUserRole(user);

  if (role === 'client') redirect('/dashboard');
  if (role === 'contractor') redirect('/dashboard/contractor');
  if (role === 'admin') redirect('/admin');
  
  // Redirect to role selection page if user is logged in but has no role
  if (user && !role) redirect('/select-role');

  const services = await loadServices();

  return (
    <div className="home-font-theme flex min-h-screen w-full flex-col overflow-x-hidden">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(businessInfo) }} />
      <Header />
      <main className="flex-1 flex flex-col w-full overflow-x-hidden">

        
        <HeroSection />
        <ServicesSection initialServices={services} />
        <div id='about'><About /></div>
        <TeamSection />
        <WhyChooseUs/>
        <div id="contact"><ContactComponent /></div>
      </main>
      {/* Room under the footer for the phone tab bar. */}
      <div className="pb-24 lg:pb-0">
        <Footer />
      </div>
      <AppTabBar />
    </div>
  );
}
