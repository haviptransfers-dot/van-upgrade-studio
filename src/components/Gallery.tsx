import { useHomeExtra } from "@/lib/homeExtra";
import Link from "@/components/LocalizedLink";
import OptimizedImage from "@/components/OptimizedImage";
import { hostedImageUrl } from "@/lib/mediaUrl";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import gallery1 from "@/assets/gallery-1.webp";
import gallery2 from "@/assets/gallery-2.webp";
import gallery3 from "@/assets/gallery-3.webp";
import gallery4 from "@/assets/gallery-4.webp";
import gallery5 from "@/assets/gallery-5.jpg";
import gallery6 from "@/assets/gallery-6.jpg";
import airportPickupVan from "@/assets/airport-pickup-van.jpg.asset.json";
import driverHandshake from "@/assets/driver-handshake-airport.jpg.asset.json";
import vanAthensChildSeat from "@/assets/van-athens-child-seat.jpg.asset.json";
import vitoVipLookCollage from "@/assets/mercedes-vito-vip-look-collage.jpg.asset.json";

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.12, duration: 0.6 },
  }),
};

const images: { src: string; alt: string; fit?: string }[] = [
  { src: gallery1, alt: "Mercedes Vito exterior with open door" },
  { src: gallery2, alt: "Mercedes Vito VIP quilted cognac leather rear seats" },
  { src: gallery3, alt: "Black Mercedes Vito parked in front of a luxury Athens hotel entrance" },
  { src: gallery4, alt: "H&A Tours ΕΕ van with Athens Acropolis view" },
  { src: gallery5, alt: "Mercedes Vito VIP open sliding door showing cognac leather seats with ambient lighting" },
  { src: gallery6, alt: "Mercedes Vito VIP interior with diamond-stitched black leather seats and blue ambient floor lighting" },
  { src: hostedImageUrl(airportPickupVan.url), alt: "H&A Tours ΕΕ chauffeur opening the Mercedes Vito VIP door for a traveler with luggage at Athens Airport" },
  { src: hostedImageUrl(driverHandshake.url), alt: "H&A Tours ΕΕ driver welcoming a client with a handshake at Athens Airport, Acropolis in the background" },
  { src: hostedImageUrl(vitoVipLookCollage.url), alt: "H&A Tours ΕΕ Mercedes Vito VIP presentation with exterior, interior and detail views", fit: "object-contain bg-background" },
  { src: hostedImageUrl(vanAthensChildSeat.url), alt: "Mother securing her child in a child seat inside the Mercedes Vito VIP, Acropolis in the background" },
];

const Gallery = ({ home = false }: { home?: boolean }) => {
  const { t } = useTranslation();
  const homeExtra = useHomeExtra(home);
  return (
  <section id="gallery" className="py-16 md:py-24 px-4">
    <div className="container mx-auto max-w-6xl">
      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
        className="text-center mb-12 md:mb-16"
      >
        <motion.p variants={fadeUp} custom={0} className="text-primary uppercase tracking-[0.2em] text-xs md:text-sm mb-3">
          {homeExtra ? <Link to="/blog/mercedes-vito-vip-chauffeur-service-athens">{t("gallery.eyebrow")}</Link> : t("gallery.eyebrow")}
        </motion.p>
        <motion.h2 variants={fadeUp} custom={1} className="font-display text-3xl md:text-5xl font-bold">
          {t("gallery.title")}
        </motion.h2>
      </motion.div>
      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
        className="grid grid-cols-1 sm:grid-cols-2 gap-4"
      >
        {images.map((img, i) => (
          <motion.div
            key={img.alt}
            variants={fadeUp}
            custom={i}
            className="overflow-hidden rounded-lg group"
          >
            <OptimizedImage
              src={img.src}
              alt={t(`seoUi.galleryAlts.${i}`)}
              loading="lazy"
              decoding="async"
              width={800}
              height={600}
              className={`w-full h-56 sm:h-72 ${img.fit ?? "object-cover"} transition-transform duration-500 group-hover:scale-105`}
            />
          </motion.div>
        ))}
      </motion.div>
    </div>
  </section>
  );
};

export default Gallery;
