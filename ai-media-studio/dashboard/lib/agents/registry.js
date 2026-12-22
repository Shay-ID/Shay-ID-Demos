export const AGENTS = {
  media_trend_intelligence: {
    id: "media_trend_intelligence",
    name: "Trend Intelligence",
    workflow: "trending_media",
    purpose: "Research audience interests, emerging topics, and evidence-backed content opportunities.",
    inputs: ["audience", "markets", "topic_constraints"],
    outputs: ["trend_report", "opportunity_scores", "source_log"],
    providerRequired: true
  },
  media_studio: {
    id: "media_studio",
    name: "Media Studio",
    workflow: "trending_media",
    purpose: "Turn an approved research brief into an original short-form story and production package.",
    inputs: ["approved_brief", "format", "duration", "tone"],
    outputs: ["script", "scene_plan", "production_notes"],
    providerRequired: true
  },
  media_quality: {
    id: "media_quality",
    name: "Media Quality",
    workflow: "trending_media",
    purpose: "Review originality, factual support, editorial quality, accessibility, and rights evidence.",
    inputs: ["draft_artifact", "source_log", "rights_manifest"],
    outputs: ["quality_report", "review_decision"],
    providerRequired: true
  },
  product_opportunity_intelligence: {
    id: "product_opportunity_intelligence",
    name: "Product Opportunity",
    workflow: "digital_products",
    purpose: "Research customer problems, demand signals, competition, and viable digital-product opportunities.",
    inputs: ["audience", "market", "constraints"],
    outputs: ["opportunity_report", "validation_questions"],
    providerRequired: true
  },
  digital_product_studio: {
    id: "digital_product_studio",
    name: "Digital Product Studio",
    workflow: "digital_products",
    purpose: "Develop a validated product concept into a structured product draft and supporting materials.",
    inputs: ["approved_opportunity", "product_requirements"],
    outputs: ["product_draft", "product_outline", "delivery_notes"],
    providerRequired: true
  },
  product_quality: {
    id: "product_quality",
    name: "Product Quality",
    workflow: "digital_products",
    purpose: "Check product completeness, usability, accuracy, originality, and customer-readiness.",
    inputs: ["product_draft", "requirements", "evidence"],
    outputs: ["product_quality_report", "review_decision"],
    providerRequired: true
  },
  product_promo_creative: {
    id: "product_promo_creative",
    name: "Promo Creative",
    workflow: "product_promotion",
    purpose: "Create evidence-aligned promotional concepts for products that have passed owner approval.",
    inputs: ["approved_product", "audience", "claims_evidence", "channel"],
    outputs: ["campaign_concept", "creative_brief", "claims_checklist"],
    providerRequired: true
  }
};

export const WORKFLOWS = [
  {
    id: "trending_media",
    name: "Trending Media",
    description: "Discover trends, create original videos and run editorial QA.",
    agentIds: ["media_trend_intelligence", "media_studio", "media_quality"]
  },
  {
    id: "digital_products",
    name: "Digital Products",
    description: "Research demand, build useful products and verify quality.",
    agentIds: ["product_opportunity_intelligence", "digital_product_studio", "product_quality"]
  },
  {
    id: "product_promotion",
    name: "Product Promotion",
    description: "Create evidence-aligned campaigns for approved products.",
    agentIds: ["product_promo_creative", "media_quality", "product_quality"]
  }
];

export const AGENT_EXECUTION_STATE = "awaiting_provider_and_runner";
