import { sql } from 'drizzle-orm';
import { boolean, customType, doublePrecision, integer, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

// Existing Supabase tables store serialized JSON in text columns.
const jsonText = customType<{ data: unknown; driverData: string }>({
  dataType: () => 'text',
  toDriver: (value) => JSON.stringify(value),
  fromDriver: (value) => JSON.parse(value),
});

const instant = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

// Auth tables for better-auth
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified")
    .default(false)
    .notNull(),
  image: text("image"),
  createdAt: instant("created_at")
    .defaultNow()
    .notNull(),
  updatedAt: instant("updated_at")
    .defaultNow()
    .notNull(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: instant("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: instant("created_at").notNull(),
  updatedAt: instant("updated_at").notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: instant("access_token_expires_at"),
  refreshTokenExpiresAt: instant("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: instant("created_at").notNull(),
  updatedAt: instant("updated_at").notNull(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: instant("expires_at").notNull(),
  createdAt: instant("created_at").defaultNow(),
  updatedAt: instant("updated_at").defaultNow(),
});

export const designs = pgTable('designs', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  avatarMeasurements: jsonText('avatar_measurements').notNull(),
  photoUrls: jsonText('photo_urls').notNull(),
  designData: jsonText('design_data').default(sql`'{}'`),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const garments = pgTable('garments', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  type: text('type').notNull(),
  description: text('description'),
  imageUrl: text('image_url'),
  price: doublePrecision('price').notNull(),
  category: text('category').notNull(),
  measurements: jsonText('measurements'),
  qualityRating: integer('quality_rating'),
  history: text('history'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const materials = pgTable('materials', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  origin: text('origin').notNull(),
  gsm: integer('gsm').notNull(),
  stretch: doublePrecision('stretch').notNull(),
  drape: doublePrecision('drape').notNull(),
  colors: jsonText('colors').notNull(),
  textureUrl: text('texture_url').notNull(),
  careInstructions: text('care_instructions').notNull(),
  artisanOrigin: text('artisan_origin').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const userAvatars = pgTable('user_avatars', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  measurements: jsonText('measurements').notNull(),
  photos: jsonText('photos').notNull(),
  unitPreference: text('unit_preference').notNull().default('cm'),
  updatedAt: text('updated_at').notNull(),
});

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  totalPrice: doublePrecision('total_price').notNull(),
  status: text('status').notNull().default('pending'),
  invoiceNo: text('invoice_no').notNull().unique(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const avatars = pgTable('avatars', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  measurements: jsonText('measurements').notNull(),
  photos: jsonText('photos').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const avatarSessions = pgTable('avatar_sessions', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  status: text('status').notNull(),
  captureViews: jsonText('capture_views').notNull(),
  inputImageUrls: jsonText('input_image_urls').notNull(),
  normalizedImageUrls: jsonText('normalized_image_urls').default(sql`'{}'`),
  maskUrls: jsonText('mask_urls').default(sql`'{}'`),
  previewImageUrls: jsonText('preview_image_urls').default(sql`'[]'`),
  resultGlbUrl: text('result_glb_url'),
  resultObjUrl: text('result_obj_url'),
  resultMeta: jsonText('result_meta').default(sql`'{}'`),
  pipelineVersion: text('pipeline_version').notNull().default('phase1-smpl-baseline'),
  errorCode: text('error_code'),
  errorMessage: text('error_message'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});
