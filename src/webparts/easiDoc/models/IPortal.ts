export interface IWelcomeCard {
  title: string;
  description: string;
  icon: string;
  link: string; // relative path to content file
}

export interface IWelcomeConfig {
  title: string;
  subtitle: string;
  heroImage?: string; // Server-relative URL to banner image in doc library
  cards: IWelcomeCard[];
}

export interface IPortal {
  id: string;          // PortalId slug (e.g., "getting-started")
  title: string;
  subtitle: string;
  icon: string;        // Icon name (e.g., "book", "database")
  order: number;       // Sort order (default 999)
  welcomeConfig?: IWelcomeConfig;
}
