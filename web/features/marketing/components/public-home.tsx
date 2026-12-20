import Link from "next/link";
import Image from "next/image";
import { ArrowRightIcon } from "@/shared/components/icons";
import { publicEntryLinks } from "../services/public-content";
import { PublicFaq, PublicProblems } from "./public-platform-sections";
import { PublicShell } from "./public-shell";

export function PublicHome() {
  return (
    <PublicShell active="/">
      <section className="marketing-hero" aria-labelledby="marketing-hero-title">
        <div className="marketing-hero__copy">
          <p className="marketing-hero__eyebrow page-reveal__item" style={{ animationDelay: "40ms" }}>
            Le quotidien, mieux cuisiné
          </p>
          <h1
            id="marketing-hero-title"
            className="marketing-hero__title page-reveal__item"
            style={{ animationDelay: "100ms" }}
          >
            Vous tenez
            <br />
            la maison.
            <br />
            <em>On tient le reste.</em>
          </h1>
          <p
            className="marketing-hero__description page-reveal__item"
            style={{ animationDelay: "180ms" }}
          >
            Le logiciel de gestion qui laisse les restaurateurs indépendants se concentrer sur ce
            qu&apos;ils font de mieux : recevoir, régaler, recommencer.
          </p>
          <div
            className="marketing-hero__actions page-reveal__item"
            style={{ animationDelay: "250ms" }}
          >
            <Link href={publicEntryLinks.capabilities} className="marketing-hero__primary">
              Découvrir les espaces
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
            <Link href={publicEntryLinks.preview} className="marketing-hero__secondary">
              <span className="marketing-hero__play" aria-hidden="true">▶</span>
              Ouvrir l&apos;aperçu
            </Link>
          </div>
          <p className="marketing-hero__note page-reveal__item" style={{ animationDelay: "290ms" }}>
            Sans compte pour parcourir · Les exemples sont signalés
          </p>
          <div className="marketing-hero__proof page-reveal__item" style={{ animationDelay: "340ms" }}>
            <div className="marketing-hero__proof-mark" aria-hidden="true">
              <span>4</span>
              <span>7</span>
              <span>XOF</span>
            </div>
            <p>
              Des repères nets pour votre service.
              <span>4 états distincts · 7 étapes guidées · Montants en francs entiers</span>
            </p>
          </div>
        </div>

        <div className="marketing-hero__visual page-reveal__image">
          <figure className="marketing-hero__photo">
            <Image
              src="/images/menu-poisson-demo.jpg"
              alt="Poisson grillé accompagné d’attiéké et de légumes frais"
              fill
              sizes="(max-width: 900px) 100vw, 52vw"
              quality={75}
              preload
              className="marketing-hero__image"
            />
            <span className="marketing-hero__photo-label">L&apos;art du service, sans le flou</span>
          </figure>

          <aside className="marketing-hero__preview" aria-label="Exemple d'écran de service">
            <div className="marketing-hero__preview-head">
              <p className="marketing-hero__preview-kicker">Exemple de données</p>
              <span className="marketing-hero__preview-seal">Démo</span>
            </div>
            <p className="marketing-hero__preview-title">Le service du soir</p>
            <div className="marketing-hero__preview-summary">
              <div>
                <p className="marketing-hero__preview-count">38</p>
                <p className="marketing-hero__preview-caption">couverts attendus</p>
              </div>
              <span className="marketing-hero__preview-status">
                <span aria-hidden="true" />
                En cours
              </span>
            </div>
            <div className="marketing-hero__preview-footer">
              <span aria-hidden="true" className="marketing-hero__preview-bars">
                {[38, 62, 45, 78, 56, 88, 70, 94, 64, 82].map((height, index) => (
                  <i key={index} style={{ height: `${height}%` }} />
                ))}
              </span>
              <span>Une vue claire du service</span>
            </div>
          </aside>
          <p className="marketing-hero__image-index" aria-hidden="true">01 / 04</p>
        </div>
      </section>

      <div className="ticker justify-center text-center">
        <span>Prix en F CFA</span>
        <span aria-hidden="true">·</span>
        <span>Quatre états séparés</span>
        <span aria-hidden="true">·</span>
        <span>Décision humaine</span>
        <span aria-hidden="true">·</span>
        <span>Pensé pour le téléphone</span>
        <span aria-hidden="true">·</span>
        <span>Saisies conservées sur l&apos;appareil</span>
      </div>

      <div className="mx-auto w-full max-w-7xl space-y-14 px-4 py-14 sm:px-6 sm:space-y-20 lg:px-8 lg:py-20">
        <PublicProblems />
        <PublicFaq />
      </div>
    </PublicShell>
  );
}
