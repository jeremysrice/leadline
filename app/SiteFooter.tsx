import { cacheLife } from "next/cache";

// new Date() can't run during prerender with cacheComponents on, so the year
// is cached. 'days' re-checks daily, so it rolls over within a day of New Year.
async function getCurrentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

export default async function SiteFooter() {
  const year = await getCurrentYear();
  return (
    <footer className="site-footer">
      <div className="container">
        <p>&copy; {year} LeadLine. All rights reserved.</p>
      </div>
    </footer>
  );
}
