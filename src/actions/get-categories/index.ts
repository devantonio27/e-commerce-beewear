"use server";

import { asc } from "drizzle-orm";

import { db } from "@/db";
import { categoryTable } from "@/db/schema";

export const getCategories = async () => {
  return db.query.categoryTable.findMany({
    orderBy: [asc(categoryTable.createdAt)],
  });
};
