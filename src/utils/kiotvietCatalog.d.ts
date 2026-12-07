export interface SubIndustryItem {
  name: string
  icon: string
}

export interface IndustryGroup {
  key: string
  shortLabel: string
  title: string
  tagline: string
  icon: string
  accent: string
  summary: string
  subIndustries: SubIndustryItem[]
  highlights: string[]
}

export interface PricingPlan {
  name: string
  price: string
  unit: string
  popular: boolean
  desc: string
  features: string[]
}

export interface PricingComparisonRow {
  label: string
  values: [string, string, string]
}

export interface PricingTab {
  key: string
  label: string
  heading: string
  note: string
  plans: PricingPlan[]
  comparisonRows: PricingComparisonRow[]
}

export interface SimpleFaq {
  q: string
  a: string
}

export declare const KIOTVIET_INDUSTRIES: IndustryGroup[]
export declare const KIOTVIET_PRICING_TABS: PricingTab[]
export declare const PRICING_FAQS: SimpleFaq[]
export declare const INDUSTRIES_FAQS: SimpleFaq[]
