export const AGENTS = Object.freeze({
  intelligence: {
    id: "intelligence",
    name: "Intelligence Agent",
    capabilities: [
      "trend_discovery",
      "breaking_news_monitoring",
      "source_discovery",
      "claim_corroboration",
      "audience_intelligence",
      "competitor_research",
      "product_demand_validation",
      "opportunity_scoring"
    ]
  },
  media_studio: {
    id: "media_studio",
    name: "Media Studio Agent",
    capabilities: [
      "story_development",
      "scriptwriting",
      "visual_planning",
      "asset_rights_manifest",
      "narration_preparation",
      "video_assembly",
      "captions",
      "platform_packaging"
    ]
  },
  learning_product: {
    id: "learning_product",
    name: "Learning Product Agent",
    capabilities: [
      "product_brief",
      "ebook_creation",
      "guide_creation",
      "spreadsheet_creation",
      "template_creation",
      "workbook_creation",
      "course_creation",
      "product_bundle",
      "storefront_copy"
    ]
  },
  growth_commerce: {
    id: "growth_commerce",
    name: "Growth & Commerce Agent",
    capabilities: [
      "publishing_preparation",
      "campaign_tracking",
      "store_listing_preparation",
      "affiliate_disclosure",
      "analytics_collection",
      "conversion_analysis",
      "revenue_reconciliation"
    ]
  },
  quality_compliance: {
    id: "quality_compliance",
    name: "Independent Quality & Compliance Agent",
    capabilities: [
      "fact_check",
      "originality_review",
      "copyright_review",
      "asset_license_review",
      "accessibility_review",
      "health_safety_review",
      "finance_safety_review",
      "platform_policy_review"
    ]
  }
});

export const ORCHESTRATOR_ID = "master_orchestrator";

export function getAgent(agentId) {
  return AGENTS[agentId] ?? null;
}

export function supportsCapability(agentId, capability) {
  return Boolean(AGENTS[agentId]?.capabilities.includes(capability));
}
