export type NavLink = { img?: string; grp?: string; to?: string; url?: string; t?: string; d?: string };
export type NavItem = { key: string; label: string; side: 'left' | 'right'; intro?: string; img?: string; links?: NavLink[]; to?: string; url?: string };
export const NAV: NavItem[] = [
  { key: 'launch', label: 'Launch', side: 'left', intro: 'Responsive launch services with small to medium-lift rockets', img: '/photos/mega-menu-launch-840x520.jpg', links: [
    { grp: 'Vehicles' }, { to: 'alpha', t: 'Alpha', d: '1,030 kg to LEO · flight-proven' }, { to: 'eclipse', img: '/photos/mega-menu-launch-2.jpg', t: 'Eclipse', d: '16,300 kg to LEO · reusable' },
    { grp: 'Services' }, { to: 'responsive-space', img: '/photos/misc-809651bf.png', t: 'Responsive Space', d: 'Launch with 24-hour notice' }] },
  { key: 'spacecraft', label: 'Spacecraft', side: 'left', intro: 'Landers & orbital vehicles with services from LEO to the Moon and beyond', img: '/photos/mega-menu-spacecraft-840x520.jpg', links: [
    { grp: 'Vehicles' }, { to: 'blue-ghost', t: 'Blue Ghost', d: 'Lunar delivery & operations' }, { to: 'elytra', t: 'Elytra', d: 'In-space services & maneuverability' }] },
  { key: 'ai', label: 'AI Solutions', side: 'left', intro: 'AI-powered software and data processing capabilities', img: '/photos/mega-menu-ai-solutions-840x520.png', links: [
    { to: 'solux', t: 'Solux', d: 'Vision navigation & spacecraft autonomy' }, { to: 'ocula', t: 'Ocula', d: 'Lunar imaging service' }, { to: 'scitec', t: 'SciTec Defense', d: 'Missile defense & space domain awareness' }] },
  { key: 'missions', label: 'Missions', side: 'left', to: 'missions' },
  { key: 'company', label: 'Company', side: 'right', intro: "Who we are and what's new", img: '/photos/mega-menu-company-840x520.jpg', links: [
    { to: 'company', t: 'About Firefly', d: 'Mission, vision and team' }, { to: 'news', t: 'News', d: 'Press releases & blogs' },
    { url: 'https://www.flickr.com/photos/fireflyspace/albums', t: 'Imagery Gallery', d: 'Under News · albums on Flickr' },
    { to: 'ethics', t: 'Ethics', d: 'Code of business conduct' }, { to: 'suppliers', t: 'Suppliers', d: 'Supplier code and interest form' },
    { to: 'rocket-ranch', t: 'Rocket Ranch', d: 'Production and test site' }, { to: 'gloworks', t: 'Gloworks Lab', d: 'Technology innovation lab' },
    { url: 'https://fireflyspace.myshopify.com/', t: 'Shop', d: 'Firefly merchandise' }] },
  { key: 'careers', label: 'Careers', side: 'right', to: 'careers' },
  { key: 'investors', label: 'Investors', side: 'right', url: 'https://investors.fireflyspace.com/' },
];
export const href = (l: { to?: string; url?: string }) => l.url ?? (l.to === 'alpha' ? '/' : `/p/${l.to}/`);
// stub pages: every internal target that isn't the Alpha page
export const STUBS = (() => {
  const m = new Map<string, { slug: string; title: string; desc: string; section: string }>();
  NAV.forEach(n => {
    if (n.to && n.to !== 'alpha') m.set(n.to, { slug: n.to, title: n.label, desc: n.intro ?? '', section: n.label });
    n.links?.forEach(l => { if (l.to && l.to !== 'alpha') m.set(l.to, { slug: l.to, title: l.t!, desc: l.d!, section: n.label }); });
  });
  return [...m.values()];
})();
