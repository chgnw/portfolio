import { FiArrowUpRight } from "react-icons/fi";
import { Icon } from "@/components/icons/Icon";
import { Empty } from "./SectionHeading";
import { SmartLink } from "./SmartLink";
import type { SectionProps } from "./types";

const NETWORKS: Record<string, string> = {
  "linkedin.com": "LinkedIn", "github.com": "GitHub", "instagram.com": "Instagram", "x.com": "X", "twitter.com": "X",
  "facebook.com": "Facebook", "youtube.com": "YouTube", "dribbble.com": "Dribbble", "behance.net": "Behance", "medium.com": "Medium",
};

/** Names the service a link points to ("GitHub"), so a handle like "chgnw" still says where it goes. */
function networkOf(url: string | null): string {
  if (!url) return "";
  if (url.startsWith("mailto:")) return "Email";
  if (url.startsWith("tel:")) return "Phone";
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    return NETWORKS[host] ?? host;
  } catch {
    return "";
  }
}

/** Contacts: a large closing heading and the owner's links. There is deliberately no form. */
export const Contacts = ({ view }: SectionProps) => {
  const t = view.texts.contacts;
  return (
    <>
      <h2 className="display text-[clamp(3.25rem,7.4vw,6rem)]">{t.heading}</h2>
      {t.tagline && <p className="mt-4 max-w-[46ch] text-lg leading-relaxed text-ink-soft md:mt-5 md:text-xl">{t.tagline}</p>}

      {view.socialLinks.length === 0 ? (
        <div className="mt-8"><Empty>{t.empty}</Empty></div>
      ) : (
        <ul className="mt-8 border-t border-line md:mt-14">
          {view.socialLinks.map((link, i) => (
            <li key={i} className="border-b border-line">
              <SmartLink
                href={link.url}
                className={`group flex items-center gap-3.5 py-4 transition-[background-color,padding] duration-300 ease-out-quint md:gap-6 md:rounded-[20px] md:px-1 md:py-7
                  ${link.url ? "md:hover:bg-sand md:hover:px-5" : ""}`}
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sand text-ink transition-colors md:h-14 md:w-14 md:group-hover:bg-paper">
                  <Icon icon={link.icon} size={20} />
                </span>
                <span className="display min-w-0 flex-1 truncate text-[1.6rem] md:text-[2.5rem]">{link.label}</span>
                <span className="hidden text-sm text-muted sm:inline md:text-[17px]">{networkOf(link.url)}</span>
                {link.url && (
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink transition-colors md:h-12 md:w-12 md:group-hover:bg-ink md:group-hover:text-paper">
                    <FiArrowUpRight aria-hidden size={20} />
                  </span>
                )}
              </SmartLink>
            </li>
          ))}
        </ul>
      )}
    </>
  );
};
