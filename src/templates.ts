export interface TokenTemplate {
  type: "erc20" | "erc721" | "erc1155";
  name: string;
  description: string;
  defaultParams: Record<string, any>;
}

export const TOKEN_TEMPLATES: Record<string, TokenTemplate> = {
  "erc20-basic": {
    type: "erc20",
    name: "Basic ERC20",
    description: "Standard ERC20 token with optional mint and burn",
    defaultParams: {
      mintable: true,
      burnable: true,
      supply: "1000000",
    },
  },
  "erc20-governance": {
    type: "erc20",
    name: "Governance Token",
    description: "ERC20 token designed for DAO governance",
    defaultParams: {
      mintable: false,
      burnable: false,
      supply: "10000000",
    },
  },
  "erc20-stable": {
    type: "erc20",
    name: "Stablecoin Token",
    description: "ERC20 token with unlimited minting capability",
    defaultParams: {
      mintable: true,
      burnable: true,
      supply: "0",
    },
  },
  "erc721-basic": {
    type: "erc721",
    name: "Basic NFT",
    description: "Standard NFT collection with fixed supply",
    defaultParams: {
      maxSupply: 10000,
      mintPrice: "0.01",
      royaltyBps: 500,
      baseURI: "https://api.example.com/metadata/",
    },
  },
  "erc721-pfp": {
    type: "erc721",
    name: "PFP Collection",
    description: "Profile picture NFT collection with royalties",
    defaultParams: {
      maxSupply: 5000,
      mintPrice: "0.05",
      royaltyBps: 750,
      baseURI: "https://api.example.com/pfp/",
    },
  },
  "erc1155-basic": {
    type: "erc1155",
    name: "Multi-Token",
    description: "ERC1155 multi-token for game items or multi-edition art",
    defaultParams: {
      baseURI: "https://api.example.com/multi/{id}",
      contractURI: "https://api.example.com/contract",
    },
  },
};

/**
 * Get a token template by key
 */
export function getTemplate(key: string): TokenTemplate | undefined {
  return TOKEN_TEMPLATES[key];
}

/**
 * List all available templates
 */
export function listTemplates(): { key: string; template: TokenTemplate }[] {
  return Object.entries(TOKEN_TEMPLATES).map(([key, template]) => ({
    key,
    template,
  }));
}

/**
 * Get templates filtered by type
 */
export function getTemplatesByType(
  type: "erc20" | "erc721" | "erc1155"
): { key: string; template: TokenTemplate }[] {
  return listTemplates().filter(({ template }) => template.type === type);
}

/**
 * Create a deployment config from a template
 */
export function createConfigFromTemplate(
  templateKey: string,
  overrides: {
    name: string;
    symbol: string;
    [key: string]: any;
  }
): {
  name: string;
  symbol: string;
  type: string;
  [key: string]: any;
} {
  const template = TOKEN_TEMPLATES[templateKey];
  if (!template) {
    throw new Error(`Template "${templateKey}" not found`);
  }

  return {
    ...template.defaultParams,
    ...overrides,
    type: template.type,
  };
}
