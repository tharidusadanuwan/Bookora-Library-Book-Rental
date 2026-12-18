
import mongoose from "mongoose";
import { ApiError } from "../utils/ApiError.js";
import Category from "../models/Category.js";

export interface CreateCategoryInput {
  name: string;
  icon?: string;
  description?: string | null;
  sortOrder?: number;
  isActive?: boolean;
}

export interface UpdateCategoryInput {
  name?: string;
  icon?: string;
  description?: string | null;
  sortOrder?: number;
  isActive?: boolean;
}

// Get active categories (public API returns active only)
export async function getCategories(
  activeOnly: boolean,
): Promise<{
  success: boolean;
  message: string;
  data: {
    categories: Array<{
      _id: string;
      name: string;
      slug: string;
      icon: string;
      description?: string | null;
      isActive: boolean;
      sortOrder: number;
      createdAt: Date;
      updatedAt: Date;
    }>;
    total: number;
  };
}> {
  const filter = activeOnly ? { isActive: true } : {};

  const categories = await Category.find(filter)
    .sort({ sortOrder: 1, name: 1 })
    .lean();

  const total = await Category.countDocuments(filter);

  return {
    success: true,
    message: "Categories retrieved successfully",
    data: {
      categories: categories.map((c) => ({
        _id: c._id.toString(),
        name: c.name,
        slug: c.slug,
        icon: c.icon ?? "book-open",
        description: c.description ?? undefined,
        isActive: c.isActive,
        sortOrder: c.sortOrder,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
      })),
      total,
    },
  };
}

// Get category by ID
export async function getCategoryById(
  categoryId: string,
): Promise<{
  success: boolean;
  message: string;
  data: {
    category: {
      _id: string;
      name: string;
      slug: string;
      icon: string;
      description?: string | null;
      isActive: boolean;
      sortOrder: number;
      createdBy?: string | null;
      updatedBy?: string | null;
      createdAt: Date;
      updatedAt: Date;
    };
  };
}> {
  const objectId = new mongoose.Types.ObjectId(categoryId);

  const category = await Category.findById(objectId);

  if (!category) {
    throw ApiError.notFound(
      "Category not found",
      "CATEGORY_NOT_FOUND",
    );
  }

  return {
    success: true,
    message: "Category retrieved successfully",
    data: {
      category: {
        _id: category._id.toString(),
        name: category.name,
        slug: category.slug,
        icon: category.icon ?? "book-open",
        description: category.description ?? undefined,
        isActive: category.isActive,
        sortOrder: category.sortOrder,
        createdBy: category.createdBy ?? undefined,
        updatedBy: category.updatedBy ?? undefined,
        createdAt: category.createdAt,
        updatedAt: category.updatedAt,
      },
    },
  };
}

// Create category (admin only)
export async function createCategory(
  input: CreateCategoryInput,
  createdBy?: string,
): Promise<{
  success: boolean;
  message: string;
  data: {
    category: {
      _id: string;
      name: string;
      slug: string;
      icon: string;
      description?: string | null;
      isActive: boolean;
      sortOrder: number;
      createdBy?: string | null;
      updatedBy?: string | null;
      createdAt: Date;
      updatedAt: Date;
    };
  };
}> {
  const {
    name,
    icon = "book-open",
    description,
    sortOrder,
    isActive = true,
  } = input;

  // Validate category name
  if (!name || name.trim().length === 0) {
    throw ApiError.badRequest(
      "Category name is required",
      "CATEGORY_NAME_REQUIRED",
    );
  }

  const trimmedName = name.trim();

  // Check for case-insensitive duplicate name
  const existingName = await Category.findOne({
    name: new RegExp(`^${trimmedName}$`, "i"),
  }).lean();

  if (existingName) {
    throw ApiError.conflict(
      `Category name "${trimmedName}" already exists`,
      "CATEGORY_NAME_EXISTS",
    );
  }

  // Generate slug from name (lowercase, hyphenated)
  const slug = trimmedName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  // Check for case-insensitive duplicate slug
  const existingSlug = await Category.findOne({
    slug: new RegExp(`^${slug}$`, "i"),
  }).lean();

  if (existingSlug) {
    throw ApiError.conflict(
      `Category slug "${slug}" already exists`,
      "CATEGORY_SLUG_EXISTS",
    );
  }

  const order = sortOrder !== undefined ? sortOrder : 0;

  const category = await Category.create({
    name: trimmedName,
    slug,
    icon,
    description: description || null,
    sortOrder: order,
    isActive,
    createdBy: createdBy ?? null,
    updatedBy: createdBy ?? null,
  });

  return {
    success: true,
    message: "Category created successfully",
    data: {
      category: {
        _id: category._id.toString(),
        name: category.name,
        slug: category.slug,
        icon: category.icon ?? "book-open",
        description: category.description ?? undefined,
        isActive: category.isActive,
        sortOrder: category.sortOrder,
        createdBy: category.createdBy ?? createdBy ?? "system",
        updatedBy: category.updatedBy ?? createdBy ?? "system",
        createdAt: category.createdAt,
        updatedAt: category.updatedAt,
      },
    },
  };
}

// Update category (admin only)
export async function updateCategory(
  categoryId: string,
  input: UpdateCategoryInput,
  updatedBy?: string,
): Promise<{
  success: boolean;
  message: string;
  data: {
    category: {
      _id: string;
      name: string;
      slug: string;
      icon: string;
      description?: string | null;
      isActive: boolean;
      sortOrder: number;
      createdBy?: string | null;
      updatedBy?: string | null;
      createdAt: Date;
      updatedAt: Date;
    };
  };
}> {
  const objectId = new mongoose.Types.ObjectId(categoryId);

  const existingCategory = await Category.findById(objectId);

  if (!existingCategory) {
    throw ApiError.notFound(
      "Category not found",
      "CATEGORY_NOT_FOUND",
    );
  }

  const {
    name,
    icon,
    description,
    sortOrder,
    isActive,
  } = input;

  if (name !== undefined && name.trim() !== existingCategory.name) {
    const trimmedName = name.trim();

    const duplicateName = await Category.findOne({
      name: new RegExp(`^${trimmedName}$`, "i"),
      _id: { $ne: existingCategory._id },
    }).lean();

    if (duplicateName) {
      throw ApiError.conflict(
        `Category name "${trimmedName}" already exists`,
        "CATEGORY_NAME_EXISTS",
      );
    }

    existingCategory.name = trimmedName;

    const newSlug = trimmedName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    const duplicateSlug = await Category.findOne({
      slug: new RegExp(`^${newSlug}$`, "i"),
      _id: { $ne: existingCategory._id },
    }).lean();

    if (duplicateSlug) {
      throw ApiError.conflict(
        `Category slug "${newSlug}" already exists`,
        "CATEGORY_SLUG_EXISTS",
      );
    }

    existingCategory.slug = newSlug;
  }

  // Update category icon
  if (icon !== undefined) {
    existingCategory.icon = icon;
  }

  if (description !== undefined) {
    existingCategory.description = description;
  }

  if (sortOrder !== undefined) {
    existingCategory.sortOrder = sortOrder;
  }

  if (isActive !== undefined) {
    existingCategory.isActive = isActive;
  }

  existingCategory.updatedBy = updatedBy ?? null;

  await existingCategory.save();

  return {
    success: true,
    message: "Category updated successfully",
    data: {
      category: {
        _id: existingCategory._id.toString(),
        name: existingCategory.name,
        slug: existingCategory.slug,
        icon: existingCategory.icon ?? "book-open",
        description: existingCategory.description ?? undefined,
        isActive: existingCategory.isActive,
        sortOrder: existingCategory.sortOrder,
        createdBy: existingCategory.createdBy ?? undefined,
        updatedBy: existingCategory.updatedBy ?? undefined,
        createdAt: existingCategory.createdAt,
        updatedAt: existingCategory.updatedAt,
      },
    },
  };
}

// Update category status (admin only)
export async function updateCategoryStatus(
  categoryId: string,
  input: { isActive: boolean },
  updatedBy?: string,
): Promise<{
  success: boolean;
  message: string;
  data: {
    category: {
      _id: string;
      name: string;
      slug: string;
      icon: string;
      isActive: boolean;
      updatedAt: Date;
    };
  };
}> {
  const objectId = new mongoose.Types.ObjectId(categoryId);

  const existingCategory = await Category.findById(objectId);

  if (!existingCategory) {
    throw ApiError.notFound(
      "Category not found",
      "CATEGORY_NOT_FOUND",
    );
  }

  const { isActive } = input;

  if (!isActive) {
    const activeCount = await Category.countDocuments({
      isActive: true,
    });

    const bookCount = await mongoose
      .model("Book")
      .countDocuments({
        category: existingCategory.name,
      });

    if (activeCount <= 1 && bookCount > 0) {
      throw ApiError.badRequest(
        "Cannot deactivate the last active category while books reference it",
        "CATEGORY_DEACTIVATION_RESTRICTED",
      );
    }
  }

  existingCategory.isActive = isActive;
  existingCategory.updatedBy = updatedBy ?? null;

  await existingCategory.save();

  return {
    success: true,
    message: `Category ${isActive ? "activated" : "deactivated"} successfully`,
    data: {
      category: {
        _id: existingCategory._id.toString(),
        name: existingCategory.name,
        slug: existingCategory.slug,
        icon: existingCategory.icon ?? "book-open",
        isActive: existingCategory.isActive,
        updatedAt: existingCategory.updatedAt,
      },
    },
  };
}

// Delete category (admin only)
// Prevent deletion if category is referenced by books
export async function deleteCategory(
  categoryId: string,
): Promise<{
  success: boolean;
  message: string;
  data: {
    deleted: boolean;
  };
}> {
  const objectId = new mongoose.Types.ObjectId(categoryId);

  const existingCategory = await Category.findById(objectId);

  if (!existingCategory) {
    throw ApiError.notFound(
      "Category not found",
      "CATEGORY_NOT_FOUND",
    );
  }

  const bookCount = await mongoose
    .model("Book")
    .countDocuments({
      category: existingCategory.name,
    });

  if (bookCount > 0) {
    throw ApiError.badRequest(
      `Cannot delete category "${existingCategory.name}" — ${bookCount} book(s) reference it`,
      "CATEGORY_HAS_REFERENCING_BOOKS",
    );
  }

  await Category.findByIdAndDelete(objectId);

  return {
    success: true,
    message: "Category deleted successfully",
    data: {
      deleted: true,
    },
  };
}
