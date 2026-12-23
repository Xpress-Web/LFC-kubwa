import useWebsiteData from "../hooks/useWebsiteData";
import { useChurch } from "../hooks/useChurchInfo";
import { useSite } from "../hooks/useSiteContent";
import PageHero from "../components/PageHero";

import about from "../assets/images/about.jpg";

import "./SimplePages.css";
import "./Giving.css";

import { useState } from "react";

function AccountCard({ title, bank, number }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(number);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* the number is still visible to copy by hand */
    }
  };

  return (
    <article className="gb-card">
      <h3 className="gb-title">{title}</h3>
      {bank && <p className="gb-bank">{bank}</p>}
      <p className="gb-number">{number}</p>

      {navigator.clipboard && (
        <button type="button" className="gb-copy" onClick={copy}>
          {copied ? "Copied" : "Copy number"}
        </button>
      )}
    </article>
  );
}

export default function Giving() {
  const church = useChurch();
  const { t } = useSite();
  const { data: accounts, loading } = useWebsiteData("bankAccounts");

  // Accounts come from the database. If there are none yet, fall back to
  // the single account saved under Admin -> Church Information.
  const cards =
    accounts.length > 0
      ? accounts.map((a) => ({
          id: a.id,
          title: a.title,
          bank: a.bankName,
          number: a.accountNumber,
        }))
      : church.accountNumber
        ? [
            {
              id: "church-info",
              title: church.accountName || church.churchName,
              bank: church.bankName,
              number: church.accountNumber,
            },
          ]
        : [];

  return (
    <>
      <PageHero id="giving" image={about} />

      <section className="section">
        <div className="container">
          <h2 className="gb-heading">{t("giving.heading")}</h2>

          {cards.length > 0 ? (
            <div className="gb-grid">
              {cards.map((card) => (
                <AccountCard
                  key={card.id}
                  title={card.title}
                  bank={card.bank}
                  number={card.number}
                />
              ))}
            </div>
          ) : (
            !loading && (
              <p className="gb-empty">
                Bank details will be shown here soon. Please contact the church
                office for how to give.
              </p>
            )
          )}

          <div className="gb-blessing">
            <h2>{t("giving.blessing.title")}</h2>

            <blockquote>
              Every man according as he purposeth in his heart, so let him give;
              not grudgingly, or of necessity: for God loveth a cheerful giver.
              <cite>2 Corinthians 9:7</cite>
            </blockquote>

            <blockquote>
              And God is able to make all grace abound toward you; that ye,
              always having all sufficiency in all things, may abound to every
              good work.
              <cite>2 Corinthians 9:8</cite>
            </blockquote>

            <blockquote>
              Give, and it shall be given unto you; good measure, pressed down,
              and shaken together, and running over, shall men give into your
              bosom.
              <cite>Luke 6:38</cite>
            </blockquote>

            <p className="gb-prayer">
              {t("giving.blessing.prayer")}
            </p>
          </div>
        </div>
      </section>
    </>
  );
}