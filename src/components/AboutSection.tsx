import { motion } from "framer-motion";
import { useInView } from "framer-motion";
import { useRef } from "react";
import { Flame, Wheat, Heart } from "lucide-react";
import pastaImg from "@/assets/pasta-fresh.jpg";
import pizzaImg from "@/assets/pizza-oven.jpg";

const features = [
  { icon: Wheat, title: "Pasta Fresca", desc: "Täglich frisch zubereitet aus feinstem italienischem Weizenmehl." },
  { icon: Flame, title: "Steinofen Pizza", desc: "Traditionell im Steinofen gebacken – für den authentischen Geschmack." },
  { icon: Heart, title: "Con Amore", desc: "Jedes Gericht mit Liebe und original-italienischen Zutaten zubereitet." },
];

const FadeIn = ({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 30 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, delay }}
    >
      {children}
    </motion.div>
  );
};

const AboutSection = () => (
  <section id="about" className="section-padding bg-background">
    <div className="container mx-auto">
      <FadeIn>
        <div className="text-center max-w-2xl mx-auto mb-16">
          <p className="text-accent text-sm uppercase tracking-[0.2em] mb-3 font-sans font-medium">Unsere Philosophie</p>
          <h2 className="font-serif text-3xl md:text-5xl font-bold text-foreground mb-6">
            Farina – Italienische Esskultur zwischen Tradition & Moderne
          </h2>
          <p className="text-muted-foreground font-light leading-relaxed">
            „Farina" bedeutet „Mehl" – die Basis für fast jedes unserer Gerichte. Von der Tradition bis zur Moderne: Wir verwenden ausschließlich original-italienische Zutaten für kulinarische Höhenflüge.
          </p>
        </div>
      </FadeIn>

      {/* Feature cards */}
      <div className="grid md:grid-cols-3 gap-8 mb-20">
        {features.map((f, i) => (
          <FadeIn key={f.title} delay={i * 0.15}>
            <div className="text-center p-8 rounded-sm border border-border/50 hover:border-accent/30 transition-all duration-300 group">
              <div className="w-14 h-14 mx-auto mb-5 rounded-full bg-accent/10 flex items-center justify-center group-hover:bg-accent/20 transition-colors">
                <f.icon className="text-accent" size={24} />
              </div>
              <h3 className="font-serif text-xl font-semibold mb-3 text-foreground">{f.title}</h3>
              <p className="text-muted-foreground text-sm font-light leading-relaxed">{f.desc}</p>
            </div>
          </FadeIn>
        ))}
      </div>

      {/* Image + quote */}
      <FadeIn>
        <div className="grid md:grid-cols-2 gap-6 items-center">
          <div className="grid grid-cols-2 gap-4">
            <img src={pastaImg} alt="Frische Pasta" className="rounded-sm w-full h-64 object-cover" loading="lazy" />
            <img src={pizzaImg} alt="Steinofen Pizza" className="rounded-sm w-full h-64 object-cover mt-8" loading="lazy" />
          </div>
          <div className="md:pl-12">
            <blockquote className="font-serif text-2xl md:text-3xl italic text-foreground/80 leading-relaxed mb-6">
              „Zeit, die wir uns nehmen, ist Zeit, die uns etwas gibt!"
            </blockquote>
            <p className="text-muted-foreground font-light leading-relaxed">
              Genießen Sie unsere Fleisch-, Fisch- oder vegetarischen Variationen und tauchen Sie ein in „La Dolce Vita". Unsere Fleischgerichte bereiten wir auf dem offenen Grill zu – rare, medium oder durchgebraten.
            </p>
          </div>
        </div>
      </FadeIn>
    </div>
  </section>
);

export default AboutSection;
