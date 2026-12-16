// Arithmetic for the hypothetical customer-journey examples. Every input is an
// assumption the visitor (or the example) supplies; nothing here is a forecast.

export type ValueAssumptions = {
  visitorsPerMonth: number;
  /** Percent of visitors who get in touch. */
  enquiryRate: number;
  /** Percent of enquiries that become paying customers. */
  closeRate: number;
  /** Percent of those customers who would not have come without the website. */
  websiteShare: number;
  /** Average revenue per customer, excluding VAT. */
  valuePerCustomer: number;
  /** Percent of revenue left after materials and other variable costs. */
  contributionMargin: number;
  /** One-time website investment, excluding VAT. */
  investment: number;
};

export type ValueResult = {
  enquiries: number;
  customers: number;
  websiteCustomers: number;
  revenue: number;
  contribution: number;
  /** Contribution each customer leaves after variable costs. */
  contributionPerCustomer: number;
  /**
   * Break-even threshold: customers due to the website needed to cover the
   * investment, whatever the monthly volume. null when a customer leaves no
   * contribution. This is not a projection that they will arrive.
   */
  customersToCover: number | null;
  /** Months until the contribution covers the investment, or null when it never does. */
  monthsToCover: number | null;
};

const bounded = (value: number, max = Number.POSITIVE_INFINITY) =>
  Number.isFinite(value) ? Math.min(Math.max(value, 0), max) : 0;

export function calculateValue(input: ValueAssumptions): ValueResult {
  const visitors = bounded(input.visitorsPerMonth);
  const enquiries = visitors * bounded(input.enquiryRate, 100) / 100;
  const customers = enquiries * bounded(input.closeRate, 100) / 100;
  const websiteCustomers = customers * bounded(input.websiteShare, 100) / 100;
  const valuePerCustomer = bounded(input.valuePerCustomer);
  const margin = bounded(input.contributionMargin, 100) / 100;
  const investment = bounded(input.investment);
  const revenue = websiteCustomers * valuePerCustomer;
  const contribution = revenue * margin;
  const perCustomer = valuePerCustomer * margin;

  return {
    enquiries,
    customers,
    websiteCustomers,
    revenue,
    contribution,
    contributionPerCustomer: perCustomer,
    customersToCover: perCustomer > 0 ? Math.ceil(investment / perCustomer) : null,
    monthsToCover: contribution > 0 ? investment / contribution : null,
  };
}

/**
 * Which payback statement the assumptions support:
 * - "no-margin": a customer leaves nothing after variable costs, so no number of customers covers the cost;
 * - "no-contribution": there is a threshold, but the assumptions attribute no contribution to the website, so the cost is not recovered;
 * - "projected": the cost is recovered after monthsToCover months under the assumptions.
 */
export type PaybackOutcome = "no-margin" | "no-contribution" | "projected";

export function paybackOutcome(result: ValueResult): PaybackOutcome {
  if (result.customersToCover === null) return "no-margin";
  if (result.monthsToCover === null) return "no-contribution";
  return "projected";
}

/** The made-up small-business example shown on the home page. */
export const EXAMPLE_ASSUMPTIONS: ValueAssumptions = {
  visitorsPerMonth: 400,
  enquiryRate: 3,
  closeRate: 25,
  websiteShare: 100,
  valuePerCustomer: 8_000,
  contributionMargin: 40,
  investment: 11_900,
};
