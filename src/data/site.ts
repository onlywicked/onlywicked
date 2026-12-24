export const links = {
  email: "hello@arman.work",
  linkedin: "https://www.linkedin.com/in/onlywicked/",
  github: "https://github.com/onlywicked",
};

export interface Story {
  title: string;
  text: string;
  link?: { href: string; label: string };
}

export const stories = {
  me: {
    title: "When I’m not coding",
    text: "I’m probably lifting, tinkering, or pretending cold coffee is a choice.",
  },
  alpaca: {
    title: "Alpaca, April 2025 – now",
    text: "I work on the backend systems that keep fintech alive and mostly behaving.",
    link: { href: "https://alpaca.markets/", label: "Alpaca" },
  },
  midas: {
    title: "Midas Labs, August 2023 – March 2025",
    text: "I designed the AWS infrastructure and moved our React Native app to Expo. Deployment time dropped by 90%.",
    link: { href: "https://midaslabs.ca", label: "Midas Labs" },
  },
  flahmingo: {
    title: "Flahmingo, June 2021 – August 2023",
    text: "I built a fractional trading platform with real-time ledgers, running over 1,000 transactions per second.",
    link: { href: "https://flahmingo.com", label: "Flahmingo" },
  },
  sqlite: {
    title: "Distributed SQLite, in my free time",
    text: "An ambitious project to build a sharded and distributed version on S3.",
  },
  p2p: {
    title: "Peer-to-peer, in my free time",
    text: "I’m learning how P2P technologies work and tinkering with some of my own.",
  },
  tools: {
    title: "What I usually reach for",
    text: "Go, Python, TypeScript, Node.js, Java and C++. Postgres, Docker and Kubernetes underneath. React and Next.js when there’s a screen involved.",
  },
} satisfies Record<string, Story>;

export type StoryId = keyof typeof stories;

export const jobs = [
  {
    when: "2025 – now",
    title: "Senior Software Engineer, Alpaca",
    text: "Backend systems that keep fintech alive and mostly behaving.",
  },
  {
    when: "2023 – 2025",
    title: "Senior Software Engineer / SRE, Midas Labs",
    text: "Designed the AWS infrastructure for a financial product, migrated the React Native app to Expo, and built internal developer tools. Deployment time dropped by 90%, feedback cycles by 70%.",
  },
  {
    when: "2021 – 2023",
    title: "Software Engineer, Flahmingo",
    text: "Built the event-driven core of a fractional trading platform: a ledger handling 1,000 transactions per second, the identity and KYC service, and an FX system that answered 90% of requests within 300 ms.",
  },
  {
    when: "2025 – now",
    title: "Master’s in Computer Science, Heriot-Watt",
    text: "Alongside the day job.",
  },
];

export const freeTime = [
  {
    title: "Distributed SQLite",
    text: "Exploring how multiple machines can share a SQLite database backed by S3.",
  },
  {
    title: "Peer-to-peer",
    text: "Learning how to build apps that communicate without a central server.",
  },
];
