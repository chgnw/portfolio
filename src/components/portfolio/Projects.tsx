"use client";
import { useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Pagination, Autoplay } from "swiper/modules";
import { FiRotateCw } from "react-icons/fi";
import { motion, useReducedMotion } from "framer-motion";
import { Icon } from "@/components/icons/Icon";
import { Img } from "./Img";
import { SectionHeading } from "./SectionHeading";
import { SmartLink } from "./SmartLink";
import type { SectionProps } from "./types";

import "swiper/css";
import "swiper/css/pagination";

const face = { backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" } as const;

export const Projects = ({ view }: SectionProps) => {
  const t = view.texts.projects;
  const reduceMotion = useReducedMotion();
  const [flippedCards, setFlippedCards] = useState<string[]>([]);

  const toggleFlip = (id: string) =>
    setFlippedCards((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));

  return (
    <div className="mx-auto max-w-6xl">
      <SectionHeading title={t.heading} tagline={t.tagline} />
      {view.projects.length === 0 && <p className="text-center italic text-muted">{t.empty}</p>}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {view.projects.map((project) => {
          const isFlipped = flippedCards.includes(project.id);

          return (
            <div key={project.id} className="h-[34rem] w-full" style={{ perspective: "1400px" }}>
              <motion.div
                role="button"
                tabIndex={0}
                aria-pressed={isFlipped}
                aria-label={`${project.title} — ${isFlipped ? t.flipBackHint : t.flipHint}`}
                className="group relative h-full w-full cursor-pointer rounded-2xl"
                onClick={() => toggleFlip(project.id)}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return;
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    toggleFlip(project.id);
                  }
                }}
                animate={{ rotateY: isFlipped ? 180 : 0 }}
                transition={reduceMotion ? { duration: 0 } : { duration: 0.6, type: "spring", stiffness: 90, damping: 16 }}
                style={{ transformStyle: "preserve-3d" }}
              >
                {/* Front */}
                <div className="glass-effect absolute inset-0 flex flex-col overflow-hidden rounded-2xl transition-colors duration-200 group-hover:border-foreground/20" style={face} aria-hidden={isFlipped}>
                  <Swiper
                    modules={[Pagination, Autoplay]}
                    spaceBetween={0}
                    slidesPerView={1}
                    pagination={{ clickable: true }}
                    autoplay={reduceMotion ? false : { delay: 3500, disableOnInteraction: false }}
                    className="h-56 w-full shrink-0 bg-black/30"
                  >
                    {project.images.map((img, j) => (
                      <SwiperSlide key={`${img}-${j}`}>
                        <Img src={img} alt={`${project.title} screenshot ${j + 1}`} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-contain" />
                      </SwiperSlide>
                    ))}
                  </Swiper>

                  <div className="flex min-h-0 flex-1 flex-col p-6">
                    <h3 className="font-display text-xl font-semibold">{project.title}</h3>
                    <p className="mt-2 line-clamp-4 text-sm leading-relaxed text-muted whitespace-pre-line">{project.summary}</p>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {project.techStack.map((tech) => (
                        <span key={tech} className="rounded-full border border-foreground/10 bg-foreground/5 px-2.5 py-1 text-xs font-medium text-muted">
                          {tech}
                        </span>
                      ))}
                    </div>

                    <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                      <div className="flex flex-wrap gap-1">
                        {project.links.map((link, k) => (
                          <SmartLink
                            key={k}
                            href={link.url}
                            title={link.label}
                            className="flex h-9 min-w-9 items-center justify-center rounded-full px-2 text-muted transition-colors hover:bg-foreground/10 hover:text-primary"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {(link.icon.iconKey || link.icon.imageUrl) ? (
                              <Icon icon={link.icon} size={20} label={link.label} />
                            ) : (
                              <span className="text-sm underline underline-offset-4">{link.label}</span>
                            )}
                          </SmartLink>
                        ))}
                      </div>

                      <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted transition-colors group-hover:text-primary">
                        <FiRotateCw size={14} />
                        {t.flipHint}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Back */}
                <div className="glass-effect absolute inset-0 flex flex-col overflow-hidden rounded-2xl p-6" style={{ ...face, transform: "rotateY(180deg)" }} aria-hidden={!isFlipped}>
                  <h3 className="mb-4 border-b border-foreground/10 pb-3 font-display text-xl font-semibold">{project.title}</h3>

                  <div className="min-h-0 flex-1 space-y-5 overflow-y-auto pr-1 scrollbar-hide">
                    {project.details.map((d, k) => (
                      <div key={k}>
                        <h4 className="eyebrow mb-1.5">{d.heading}</h4>
                        <p className="text-sm leading-relaxed text-muted whitespace-pre-line">{d.body}</p>
                      </div>
                    ))}
                  </div>

                  <p className="mt-4 flex items-center justify-center gap-1.5 border-t border-foreground/10 pt-4 text-xs text-muted">
                    <FiRotateCw size={14} />
                    {t.flipBackHint}
                  </p>
                </div>
              </motion.div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
