import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import { connectDB } from '../config/db';
import { DocChunk } from '../models/Document';
import { ingestDocument } from '../services/ragService';

// Dummy knowledge base — edit, add, or remove entries as you like.
const DUMMY_DOCS: { source: string; text: string }[] = [
  {
    source: 'refund-policy',
    text: `Refund Policy.
Customers may request a refund within 30 days of the original purchase date. To be eligible, items must be unused, in their original packaging, and accompanied by the order number or proof of purchase. Refunds are processed back to the original payment method within 5 to 7 business days after the returned item is received and inspected. Digital products and gift cards are non-refundable. Shipping fees are non-refundable unless the return is the result of our error (for example, you received an incorrect or defective item). To start a return, email support@example.com with your order number and reason for return.`,
  },
  {
    source: 'shipping-policy',
    text: `Shipping Policy.
We ship to over 50 countries worldwide. Standard shipping within the United States takes 3 to 5 business days. International shipping takes 7 to 14 business days depending on destination. Orders placed before 2 PM EST on a business day are shipped the same day; orders placed after 2 PM or on weekends ship the next business day. Express shipping is available at checkout for an additional fee and delivers within 1 to 2 business days domestically. Tracking information is emailed to customers as soon as the package leaves our warehouse.`,
  },
  {
    source: 'privacy-policy',
    text: `Privacy Policy.
We collect personal information such as name, email address, shipping address, and payment details only to fulfill orders and provide customer support. We do not sell or share your personal data with third parties for marketing purposes. All payment information is processed through PCI-compliant payment processors and is never stored on our servers. You may request a copy of your stored data, request corrections, or request deletion at any time by emailing privacy@example.com. We use cookies to remember your cart and preferences; you can disable cookies in your browser settings.`,
  },
  {
    source: 'support-hours',
    text: `Customer Support.
Our support team is available Monday through Friday, 9 AM to 6 PM Eastern Time. We do not provide live support on weekends or major U.S. holidays, but you can email support@example.com any time and we will respond on the next business day. Live chat is available on our website during business hours. For urgent order issues, please include your order number in the subject line for faster routing. Average response time is under 4 business hours.`,
  },
  {
    source: 'warranty-policy',
    text: `Warranty.
All electronic products come with a one-year limited warranty covering manufacturing defects. The warranty does not cover accidental damage, water damage, normal wear and tear, or damage caused by misuse. To make a warranty claim, contact warranty@example.com with your order number, a description of the issue, and photographs of the defect. Approved warranty claims will be repaired or replaced at no cost. Shipping costs for warranty returns are covered by us within the United States.`,
  },
  {
    source: 'company-info',
    text: `About Us.
We are an online retailer founded in 2018, headquartered in Austin, Texas. We specialize in consumer electronics, smart home devices, and accessories. Our mission is to make quality technology accessible and easy to set up for everyone. We operate a single fulfillment center in Dallas, Texas, and partner with FedEx, UPS, and DHL for shipping. The company has approximately 80 employees and serves over 200,000 customers worldwide.`,
  },
];

async function seed() {
  await connectDB();

  // Clear existing chunks so seeding is idempotent.
  console.log('Clearing existing document chunks…');
  await DocChunk.deleteMany({});

  let total = 0;
  for (const doc of DUMMY_DOCS) {
    const count = await ingestDocument(doc.source, doc.text);
    console.log(`  ✓ ${doc.source}: ${count} chunk(s)`);
    total += count;
  }

  console.log(`\nDone. Seeded ${DUMMY_DOCS.length} documents → ${total} total chunks.`);
  await mongoose.disconnect();
}

seed().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});
