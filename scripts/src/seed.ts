import { db } from "@workspace/db";
import {
  categoriesTable,
  productsTable,
  productAnalyticsTable,
  productSalesTable,
} from "@workspace/db";

async function seed() {
  console.log("Seeding database...");

  // Categories
  const [catDesign, catDev, catMarketing, catBusiness] = await db
    .insert(categoriesTable)
    .values([
      { name: "Design", description: "UI/UX design resources" },
      { name: "Development", description: "Code and software tools" },
      { name: "Marketing", description: "Marketing and growth resources" },
      { name: "Business", description: "Business templates and guides" },
    ])
    .onConflictDoNothing()
    .returning();
  console.log("Categories seeded");

  // Products
  const products = await db
    .insert(productsTable)
    .values([
      {
        name: "Ultimate Figma UI Kit",
        subtitle: "500+ components for modern apps",
        description: "A comprehensive Figma UI kit with 500+ ready-to-use components. Perfect for designers who want to ship faster.",
        productType: "template",
        pricingType: "one_time",
        price: "49.00",
        compareAtPrice: "99.00",
        currency: "USD",
        status: "published",
        visibility: "public",
        categoryId: catDesign?.id,
        deliveryType: "instant_download",
        tags: ["figma", "ui", "design", "template"],
        slug: "ultimate-figma-ui-kit",
        seoTitle: "Ultimate Figma UI Kit - 500+ Components",
        seoDescription: "Download the most comprehensive Figma UI kit for modern app design. 500+ components, dark and light mode, fully customizable.",
        totalRevenue: "4850.00",
        totalSales: 99,
        totalDownloads: 99,
        totalViews: 1200,
      },
      {
        name: "React Dashboard Pro",
        subtitle: "Complete admin dashboard template",
        description: "A production-ready React admin dashboard with charts, tables, authentication, and 20+ pages.",
        productType: "template",
        pricingType: "one_time",
        price: "79.00",
        compareAtPrice: "149.00",
        currency: "USD",
        status: "published",
        visibility: "public",
        categoryId: catDev?.id,
        deliveryType: "instant_download",
        tags: ["react", "dashboard", "template", "typescript"],
        slug: "react-dashboard-pro",
        seoTitle: "React Dashboard Pro - Admin Template",
        seoDescription: "Build beautiful admin dashboards with React. Includes charts, tables, auth, and dark mode out of the box.",
        totalRevenue: "7110.00",
        totalSales: 90,
        totalDownloads: 90,
        totalViews: 980,
      },
      {
        name: "Email Marketing Masterclass",
        subtitle: "Build a 6-figure email list from scratch",
        description: "A complete video course on email marketing. Learn list building, copywriting, automation, and conversion optimization.",
        productType: "video_course",
        pricingType: "one_time",
        price: "129.00",
        currency: "USD",
        status: "published",
        visibility: "public",
        categoryId: catMarketing?.id,
        deliveryType: "instant_download",
        tags: ["email", "marketing", "course", "growth"],
        slug: "email-marketing-masterclass",
        totalRevenue: "5289.00",
        totalSales: 41,
        totalDownloads: 41,
        totalViews: 620,
      },
      {
        name: "AI Prompt Pack for Marketers",
        subtitle: "500+ battle-tested ChatGPT prompts",
        description: "Save hours every week with 500+ proven ChatGPT prompts for content creation, ads, SEO, and social media.",
        productType: "ai_prompt_pack",
        pricingType: "one_time",
        price: "29.00",
        currency: "USD",
        status: "published",
        visibility: "public",
        categoryId: catMarketing?.id,
        deliveryType: "instant_download",
        tags: ["ai", "chatgpt", "prompts", "marketing"],
        slug: "ai-prompt-pack-marketers",
        totalRevenue: "2349.00",
        totalSales: 81,
        totalDownloads: 81,
        totalViews: 1100,
      },
      {
        name: "Startup Financial Model",
        subtitle: "Excel template for startup finance",
        description: "A comprehensive Excel financial model template for SaaS startups. Includes revenue projections, burn rate, and fundraising scenarios.",
        productType: "template",
        pricingType: "one_time",
        price: "39.00",
        currency: "USD",
        status: "draft",
        visibility: "public",
        categoryId: catBusiness?.id,
        deliveryType: "instant_download",
        tags: ["finance", "excel", "startup", "model"],
        slug: "startup-financial-model",
        totalRevenue: "0.00",
        totalSales: 0,
        totalDownloads: 0,
        totalViews: 0,
      },
      {
        name: "SaaS Landing Page Bundle",
        subtitle: "10 high-converting landing page templates",
        description: "10 fully responsive HTML/CSS landing page templates for SaaS products. Designed to convert visitors into customers.",
        productType: "bundle",
        pricingType: "one_time",
        price: "59.00",
        compareAtPrice: "120.00",
        currency: "USD",
        status: "draft",
        visibility: "public",
        categoryId: catDev?.id,
        deliveryType: "instant_download",
        tags: ["landing-page", "html", "css", "saas"],
        slug: "saas-landing-page-bundle",
        totalRevenue: "0.00",
        totalSales: 0,
        totalDownloads: 0,
        totalViews: 0,
      },
    ])
    .onConflictDoNothing()
    .returning();
  console.log("Products seeded:", products.length);

  if (products.length === 0) {
    console.log("Products already seeded, skipping analytics seed");
    return;
  }

  // Generate analytics data for published products
  const now = new Date();
  const analyticsRows: any[] = [];
  const salesRows: any[] = [];

  for (const product of products.filter((p) => p.status === "published")) {
    // 90 days of analytics
    for (let i = 89; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split("T")[0];
      const baseSales = Math.floor(Math.random() * 3) + (i < 30 ? 2 : 1);
      const baseRevenue = baseSales * Number(product.price);

      analyticsRows.push({
        productId: product.id,
        date: dateStr,
        revenue: String(baseRevenue.toFixed(2)),
        sales: baseSales,
        downloads: baseSales,
        views: Math.floor(Math.random() * 20) + 5,
        conversionRate: baseSales > 0 ? Number((baseSales / (Math.floor(Math.random() * 20) + 5) * 100).toFixed(2)) : 0,
      });
    }

    // Recent sales events
    const customerNames = ["Alice Chen", "Bob Smith", "Carlos Rivera", "Diana Park", "Evan Nguyen", "Fiona Walsh", "George Lee", "Hannah Moore"];
    for (let i = 0; i < Math.min(product.totalSales, 20); i++) {
      const date = new Date(now);
      date.setDate(date.getDate() - Math.floor(Math.random() * 60));
      salesRows.push({
        productId: product.id,
        customerName: customerNames[i % customerNames.length],
        customerEmail: `customer${i + 1}@example.com`,
        amount: product.price,
        currency: product.currency,
        createdAt: date,
      });
    }
  }

  if (analyticsRows.length > 0) {
    await db.insert(productAnalyticsTable).values(analyticsRows).onConflictDoNothing();
    console.log("Analytics seeded:", analyticsRows.length, "rows");
  }

  if (salesRows.length > 0) {
    await db.insert(productSalesTable).values(salesRows).onConflictDoNothing();
    console.log("Sales seeded:", salesRows.length, "rows");
  }

  console.log("Seed complete!");
}

seed().catch(console.error).finally(() => process.exit(0));
