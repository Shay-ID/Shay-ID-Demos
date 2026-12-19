export const AGENTS = Object.freeze({
  media_trend_intelligence: {
    id: "media_trend_intelligence",
    name: "Media Trend Intelligence Agent",
    pipeline: "media",
    capabilities: [
      "trend_discovery",
      "reel_format_analysis",
      "hook_pattern_analysis",
      "public_example_research",
      "trend_scoring",
      "original_adaptation_brief"
    ]
  },
  media_studio: {
    id: "media_studio",
    name: "Media Studio Agent",
    pipeline: "media",
    capabilities: [
      "original_scriptwriting",
      "storyboarding",
      "visual_planning",
      "rights_manifest",
      "narration",
      "video_assembly",
      "captions",
      "platform_packaging"
    ]
  },
  media_quality: {
    id: "media_quality",
    name: "Media Quality & Editorial Agent",
    pipeline: "media_and_promo",
    capabilities: [
      "fact_check",
      "originality_review",
      "copyright_review",
      "video_technical_qa",
      "accessibility_review",
      "platform_policy_review",
      "promo_video_claim_alignment"
    ]
  },
  product_opportunity_intelligence: {
    id: "product_opportunity_intelligence",
    name: "Product Opportunity Intelligence Agent",
    pipeline: "products",
    capabilities: [
      "buyer_demand_research",
      "marketplace_research",
      "competitor_gap_analysis",
      "product_format_selection",
      "willingness_to_pay_signals",
      "product_opportunity_scoring"
    ]
  },
  digital_product_studio: {
    id: "digital_product_studio",
    name: "Digital Product Studio Agent",
    pipeline: "products",
    capabilities: [
      "ebook_creation",
      "guide_creation",
      "template_creation",
      "spreadsheet_creation",
      "workbook_creation",
      "mini_course_creation",
      "product_bundling",
      "storefront_copy"
    ]
  },
  product_quality: {
    id: "product_quality",
    name: "Product Quality & Compliance Agent",
    pipeline: "products_and_promo",
    capabilities: [
      "product_content_qa",
      "source_verification",
      "accessibility_qa",
      "plagiarism_review",
      "asset_rights_review",
      "health_finance_claim_review",
      "product_promo_claim_check"
    ]
  },
  product_promo_creative: {
    id: "product_promo_creative",
    name: "Product Promo Creative Agent",
    pipeline: "product_promotion",
    capabilities: [
      "product_audience_analysis",
      "promotional_scriptwriting",
      "educational_promo_video",
      "product_demo_video",
      "campaign_cta",
      "promo_platform_packaging"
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

export function getPipelineAgents(pipeline) {
  return Object.values(AGENTS).filter(agent =>
    agent.pipeline === pipeline || agent.pipeline.split("_and_").includes(pipeline)
  );
}
