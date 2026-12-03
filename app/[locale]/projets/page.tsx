import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { ProjectCard } from "@/components/project-card";
import { ExternalLink } from "@/components/ui/external-link";
import { GithubIcon } from "@/components/ui/github-icon";
import { Link } from "@/i18n/navigation";
import { getProfile, getProjects } from "@/lib/content";
import { resolveLocale } from "@/lib/locale";
import { pageMetadata } from "@/lib/page-metadata";
import styles from "./page.module.css";

export function generateMetadata({ params }: PageProps<"/[locale]/projets">) {
  return pageMetadata(params, "ProjectsPage", "/projets");
}

export default async function Page({ params }: PageProps<"/[locale]/projets">) {
  const locale = await resolveLocale(params);
  const [t, projects, profile] = await Promise.all([
    getTranslations("ProjectsPage"),
    getProjects(locale),
    getProfile(),
  ]);

  return (
    <div className={styles.page}>
      <div className={styles.head}>
        <div>
          <h1 className={styles.title}>{t("title")}</h1>
          <p className={styles.intro}>{t("intro")}</p>
        </div>
        <ExternalLink
          href={`https://github.com/${profile.github}`}
          className={styles.profile}
        >
          <GithubIcon />
          {profile.github}
        </ExternalLink>
      </div>
      <div className={styles.cards}>
        {projects.map((project) => (
          <ProjectCard key={project.slug} project={project} locale={locale} />
        ))}
      </div>
      <Link href="/podcast" className={styles.why}>
        <span className={styles.whyBody}>
          <Image
            src="/podcast/pizza-ananar.webp"
            alt=""
            width={56}
            height={56}
            className={styles.logo}
          />
          <span>
            <span className={styles.whyTitle}>{t("why.title")}</span>{" "}
            <span className={styles.whyText}>{t("why.text")}</span>
          </span>
        </span>
        <span aria-hidden="true" className={styles.arrow}>
          →
        </span>
      </Link>
    </div>
  );
}
