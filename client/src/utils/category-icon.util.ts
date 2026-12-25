import {
  Baby,
  BookOpen,
  Briefcase,
  Bus,
  Car,
  ChartLine,
  Cigarette,
  CircleEllipsis,
  Coffee,
  Droplets,
  Dumbbell,
  Flame,
  Fuel,
  Gamepad2,
  Gift,
  GraduationCap,
  HandCoins,
  HandHeart,
  HeartPulse,
  House,
  KeyRound,
  Landmark,
  Laptop,
  Music,
  PawPrint,
  PiggyBank,
  Pill,
  Plane,
  Receipt,
  Repeat,
  Scissors,
  Shield,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Sofa,
  SquareParking,
  Ticket,
  TrainFront,
  Trash2,
  Tv,
  Utensils,
  Wallet,
  Wifi,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";

/**
 * Categories have no icon of their own: it comes from the words of the name,
 * in Italian or English. Each entry matches the start of a word ("abbonament"
 * finds "Abbonamenti"); a trailing "$" asks for the whole word. The first rule
 * that matches wins, so the specific ones come before the generic ones
 * ("Assicurazione auto" is an insurance, "Spesa medica" is health).
 */
const RULES: [LucideIcon, string][] = [
  [Shield, "assicura insurance"],
  [PawPrint, "animal cane$ cani$ gatto$ gatta$ gatti$ veterinar pet$ pets$ dog$ dogs$ cat$ cats$"],
  [Baby, "bambin figli$ figlio$ figlia$ asilo$ neonat pannolin baby kids$ child"],
  [Pill, "farmac medicin pharmac"],
  [
    HeartPulse,
    "salute sanit medic$ medica$ medici$ medico$ mediche$ dentist visite$ health doctor",
  ],
  [Dumbbell, "palestra sport fitness gym$ piscina calcio$ padel tennis"],
  [Scissors, "parrucchier barbier estetist bellezza cosmetic hair beauty"],
  [Fuel, "carburant benzin diesel gasolio fuel petrol"],
  [SquareParking, "parchegg parking"],
  [TrainFront, "treno$ treni$ metro$ metropolitana train$ trains$ subway"],
  [Bus, "autobus bus$ tram$ mezzi$ pullman"],
  [Plane, "viagg vacanz volo$ voli$ aereo$ aerei$ hotel travel trip$ trips$ holiday flight"],
  [Wrench, "manutenzion riparazion meccanic officina idraulic repair maintenance"],
  [
    Car,
    "auto$ automobil macchina trasport moto$ motor scooter bollo$ taxi autostrad pedagg car$ cars$ transport",
  ],
  [Smartphone, "telefon cellular smartphone phone mobile$"],
  [Wifi, "internet wifi$ fibra$ adsl$ broadband"],
  [Zap, "luce$ elettric energia$ electric energy$ power$"],
  [Flame, "gas$ riscaldament heating"],
  [Droplets, "acqua$ water$"],
  [Trash2, "rifiuti$ tari$ spazzatura garbage"],
  [KeyRound, "affitt mutuo$ mutui$ rent$ mortgage"],
  [Tv, "netflix streaming tv$ televis disney$ serie$"],
  [Music, "music spotify concert"],
  [
    Gamepad2,
    "svag divertiment videogioc gioco$ giochi$ hobby hobbies tempo$ game gaming leisure entertainment",
  ],
  [Ticket, "cinema teatro$ event bigliett muse ticket theat"],
  [
    GraduationCap,
    "istruzion scuola scolastic universit cors formazion educat school course tuition",
  ],
  [BookOpen, "libr book$ books$ edicola"],
  [Gift, "regal gift complean natal christmas birthday present$ presents$"],
  [HandHeart, "donazion beneficenza donation charity"],
  [Shirt, "abbigliament vestit scarpe$ moda$ cloth shoes$ fashion"],
  [Cigarette, "sigarett tabacc fumo$ cigar tobacco"],
  [Coffee, "caffe bar$ colazion coffee breakfast"],
  [
    Utensils,
    "ristorant pizz pranz cena$ cene$ mensa delivery asporto$ restaurant lunch dinner eating$",
  ],
  [ShoppingCart, "spesa$ supermercat aliment cibo$ grocer supermarket food"],
  [Sofa, "arredament mobili$ furniture"],
  [Laptop, "elettronic tecnolog informatic computer software tech$ technolog electronic"],
  [Repeat, "abbonament subscription"],
  [
    Receipt,
    "bollett utenz tasse$ tassa$ impost fattur multa$ multe$ bill$ bills$ utilit tax$ taxes$",
  ],
  [ChartLine, "investiment dividend azioni$ interessi$ invest stocks$"],
  [PiggyBank, "risparmi saving"],
  [Landmark, "banca$ bancari commission prestit bank loan"],
  [Wallet, "stipendi salar paga$ pension tredicesim quattordicesim wage payroll"],
  [HandCoins, "rimbors bonus vendit entrat refund sale$ sales$ income"],
  [Briefcase, "lavor freelanc consulenz ufficio$ work job$ business office"],
  [House, "casa$ casaling domestic condomini home$ house"],
  [ShoppingBag, "shopping acquist amazon$ online$"],
  [CircleEllipsis, "altro$ altre$ altri$ varie$ vari$ extra$ other$ misc"],
];

const MATCHERS = RULES.map(
  ([icon, words]) =>
    [icon, new RegExp(`\\b(?:${words.replaceAll("$", "\\b").split(" ").join("|")})`)] as const,
);

/** The icon of the first name that has one: subcategory first, then its category. */
export const iconForName = (...names: (string | undefined)[]): LucideIcon | undefined => {
  for (const name of names) {
    const plain = name?.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
    const match = plain && MATCHERS.find(([, pattern]) => pattern.test(plain));
    if (match) return match[0];
  }
  return undefined;
};
