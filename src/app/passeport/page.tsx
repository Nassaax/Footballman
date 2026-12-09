import type { Metadata } from "next";
import Link from "next/link";
import { getClubCards, getPassportStadiums } from "@/lib/content";
import { PassportView } from "@/components/PassportView";
import { FavoritesList } from "@/components/FavoritesList";
import { SectionHeading } from "@/components/Section";

export const metadata: Metadata = {
  title: "Mon passeport des stades",
  description:
    "Tamponnez chaque stade de Jupiler Pro League où vous êtes allé, débloquez des badges et partagez votre tableau de chasse.",
  alternates: { canonical: "/passeport" },
  // Page personnelle, vide pour un robot : inutile de l'indexer.
  robots: { index: false, follow: true },
};

export default function PassportPage() {
  return (
    <section className="shell" style={{ paddingTop: "4rem", paddingBottom: "5rem" }}>
      <SectionHeading
        eyebrow="Passeport des stades"
        title="Combien en avez-vous fait ?"
        lede="Un tampon par stade où vous avez vu un match. Chaque enceinte compte une fois ; les badges récompensent les régions, les deux camps de Bruges et les longs déplacements."
      />

      <div style={{ marginTop: "2.5rem" }}>
        <PassportView all={getPassportStadiums()} />
      </div>

      <div style={{ marginTop: "4rem" }}>
        <SectionHeading
          eyebrow="Ma liste d'envies"
          title="Les prochains sur la liste."
          lede="Les stades marqués d'un cœur. Le passeport, c'est ce que vous avez fait ; ici, ce que vous voulez faire."
        />
        <div style={{ marginTop: "2rem" }}>
          <FavoritesList cards={getClubCards()} />
        </div>
        <Link href="/stades" className="btn btn-ghost" style={{ marginTop: "1.5rem" }}>
          Tous les stades
        </Link>
      </div>
    </section>
  );
}
