import { ThemeProvider } from './components/ThemeProvider';
import { AdminProvider } from './context/AdminContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { Hero } from './components/sections/Hero';
import { Profile } from './components/sections/Profile';
import { AppTool } from './components/sections/AppTool';
import { Portfolio } from './components/sections/Portfolio';
import { Blog } from './components/sections/Blog';
import { RecentWorks } from './components/sections/RecentWorks';
import { Contacts } from './components/sections/Contacts';
import { siteContent } from './data/content';

export function App() {
  return (
    <ThemeProvider defaultTheme="system">
      <AdminProvider>
        {/* Accessibility Skip Link */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-blue-600 focus:text-white focus:rounded-md focus:font-semibold focus:shadow-lg focus:outline-none"
        >
          본문 바로가기
        </a>

        <div className="flex flex-col min-h-screen">
          <Header title={siteContent.title} />

          <main id="main-content" className="flex-grow">
            <Hero
              role={siteContent.profile.role}
              headline={siteContent.headline}
              subheadline={siteContent.profile.headline}
              primaryCtaText={siteContent.primaryCtaText}
            />

            <Profile profile={siteContent.profile} />

            <AppTool />

            <Portfolio />

            <Blog categories={siteContent.blogCategories} />

            <RecentWorks />

            <Contacts links={siteContent.externalLinks} />
          </main>

          <Footer
            title={siteContent.title}
            links={siteContent.externalLinks}
          />
        </div>
      </AdminProvider>
    </ThemeProvider>
  );
}

export default App;
