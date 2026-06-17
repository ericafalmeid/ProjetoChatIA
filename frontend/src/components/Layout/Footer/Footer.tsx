type FooterLink = {
  label: string;
  href: string;
};

type FooterProps = {
  brandName?: string;
  links?: FooterLink[];
  className?: string;
};

const defaultLinks: FooterLink[] = [
  {
    label: "Terms",
    href: "/terms",
  },
  {
    label: "Privacy",
    href: "/privacy",
  },
  {
    label: "Support",
    href: "/support",
  },
];

export function Footer({
  brandName = "PixPro AI",
  links = defaultLinks,
  className = "",
}: FooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer
      className={[
        "flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-center text-xs text-slate-500",
        className,
      ].join(" ")}
    >
      <span>© {currentYear}</span>

      <span>{brandName}</span>

      <nav
        className="flex items-center justify-center gap-5"
        aria-label="Footer navigation"
      >
        {links.map((link) => (
          <a
            key={link.href}
            href={link.href}
            className="transition-colors hover:text-violet-600"
          >
            {link.label}
          </a>
        ))}
      </nav>
    </footer>
  );
}