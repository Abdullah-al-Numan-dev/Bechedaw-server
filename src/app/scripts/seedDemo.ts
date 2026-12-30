import mongoose from "mongoose";
import { connectDB } from "../config/database.js";
import { auth } from "../lib/auth.js";
import { Category } from "../modules/category/category.model.js";
import { Listing } from "../modules/listing/listing.model.js";
import { Order } from "../modules/order/order.model.js";
import { Review } from "../modules/review/review.model.js";
import { userRepository } from "../modules/user/user.repository.js";

type Condition = "new" | "like-new" | "used" | "refurbished";
type Status = "active" | "pending" | "sold";
type Item = [string, string, number, Condition, string, Status];

const items: Item[] = [
  ["iPhone 12 128GB", "Electronics", 28000, "used", "Dhaka", "active"],
  ["Dell Latitude Laptop", "Electronics", 32000, "refurbished", "Sylhet", "active"],
  ["Sony Headphones", "Electronics", 6500, "like-new", "Chattogram", "active"],
  ["Canon DSLR Camera", "Electronics", 27000, "used", "Dhaka", "active"],
  ["Wooden Study Table", "Furniture", 4500, "used", "Sylhet", "active"],
  ["Three Seater Sofa", "Furniture", 15000, "used", "Dhaka", "active"],
  ["Office Chair", "Furniture", 3800, "like-new", "Khulna", "active"],
  ["Honda CB Hornet", "Vehicles", 135000, "used", "Sylhet", "active"],
  ["Phoenix Bicycle", "Vehicles", 7500, "used", "Rajshahi", "active"],
  ["HSC Science Book Set", "Books", 1200, "used", "Dhaka", "active"],
  ["English Novel Collection", "Books", 900, "like-new", "Sylhet", "active"],
  ["Programming Books Bundle", "Books", 2200, "used", "Chattogram", "active"],
  ["Leather Jacket", "Fashion", 2800, "like-new", "Dhaka", "active"],
  ["Jamdani Saree", "Fashion", 3500, "new", "Narayanganj", "active"],
  ["Sneakers Size 42", "Fashion", 1800, "used", "Sylhet", "active"],
  ["Walton Refrigerator", "Home Appliances", 18000, "used", "Dhaka", "active"],
  ["Microwave Oven", "Home Appliances", 6000, "refurbished", "Sylhet", "active"],
  ["Washing Machine", "Home Appliances", 12500, "used", "Chattogram", "active"],
  ["Gaming Monitor", "Electronics", 14000, "like-new", "Dhaka", "pending"],
  ["Bookshelf", "Furniture", 2500, "used", "Sylhet", "pending"],
  ["Samsung Tablet", "Electronics", 16000, "used", "Dhaka", "sold"],
  ["Dining Table Set", "Furniture", 19000, "used", "Sylhet", "sold"],
  ["Electric Guitar", "Electronics", 9500, "like-new", "Dhaka", "sold"],
  ["Mountain Bike", "Vehicles", 11000, "used", "Khulna", "sold"],
  ["Air Fryer", "Home Appliances", 4200, "like-new", "Dhaka", "sold"],
  ["Smart Watch", "Electronics", 3200, "used", "Sylhet", "sold"],
  ["Winter Coat", "Fashion", 2100, "used", "Dhaka", "sold"],
];

// Paste real photo URLs here, using the listing title as the key
const photos: Record<string, string> = {};

const imageFor = (title: string) =>
  photos[title] ?? `https://placehold.co/800x600/png?text=${encodeURIComponent(title)}`;

const monthsAgo = (count: number) => {
  const date = new Date();
  date.setDate(1);
  date.setMonth(date.getMonth() - count);
  return date;
};

const ensureUser = async (name: string, email: string, password: string, accountType: string) => {
  if (!(await userRepository.findByEmail(email))) {
    await auth.api.signUpEmail({ body: { name, email, password, accountType } });
  }
  return (await userRepository.findByEmail(email))!;
};

const seed = async () => {
  const password = process.env.DEMO_PASSWORD;
  if (!password) throw new Error("Set DEMO_PASSWORD in .env");
  await connectDB();

  const seller = await ensureUser("Demo Seller", "seller@bechedaw.com", password, "sell");
  const buyer = await ensureUser("Demo Buyer", "buyer@bechedaw.com", password, "buy");
  await userRepository.updateById(String(seller._id), {
    sellerStatus: "approved",
    businessName: "Sylhet Second Hand",
    businessDescription: "Carefully checked pre-owned goods.",
  });

  const categoryIds = new Map<string, mongoose.Types.ObjectId>();
  for (const name of new Set(items.map((item) => item[1]))) {
    const category =
      (await Category.findOne({ name })) ??
      (await Category.create({
        name,
        description: `Pre-owned ${name} listed by the community`,
        image: imageFor(name),
      }));
    categoryIds.set(name, category._id);
  }

  // Only the demo seller's data is replaced, so the script is safe to rerun
  await Promise.all([
    Listing.deleteMany({ sellerId: seller._id }),
    Order.deleteMany({ sellerId: seller._id }),
    Review.deleteMany({ sellerId: seller._id }),
  ]);

  const listings = await Listing.insertMany(
    items.map(([title, category, price, condition, location, status], index) => ({
      title,
      description: `${title} in ${condition} condition. Available in ${location} and checked by the seller.`,
      images: [imageFor(title)],
      price,
      categoryId: categoryIds.get(category)!,
      condition,
      location,
      sellerId: seller._id,
      status,
      isFeatured: status === "active" && index % 3 === 0,
      views: (index * 17) % 90,
      createdAt: monthsAgo(index % 6),
      updatedAt: monthsAgo(index % 6),
    })),
    { timestamps: false },
  );

  const sold = listings.filter((listing) => listing.status === "sold");
  const orders = await Order.insertMany(
    sold.map((listing, index) => {
      const date = monthsAgo(index % 6);
      // The last order stays unshipped to show a pending shipment
      const status = index === sold.length - 1 ? ("confirmed" as const) : ("delivered" as const);
      return {
        buyerId: buyer._id,
        sellerId: seller._id,
        listingId: listing._id,
        listingTitle: listing.title,
        listingImage: listing.images[0],
        amount: listing.price,
        status,
        paymentStatus: "paid" as const,
        shippingAddress: { name: "Demo Buyer", phone: "01700000000", address: "Zindabazar", city: "Sylhet" },
        timeline: [{ status, at: date }],
        createdAt: date,
        updatedAt: date,
      };
    }),
    { timestamps: false },
  );

  const comments = [
    "Item matched the description. Smooth deal.",
    "Good condition and quick delivery.",
    "Fair price and a helpful seller.",
    "Very satisfied, I would buy again.",
  ];
  await Review.insertMany(
    comments.map((comment, index) => ({
      orderId: orders[index]._id,
      reviewerId: buyer._id,
      sellerId: seller._id,
      listingId: orders[index].listingId,
      rating: index === 2 ? 4 : 5,
      comment,
    })),
  );

  // Hide the earlier test listing and remove the hand-edited test order
  await Listing.updateMany({ title: "Used iPhone 12" }, { isDeleted: true });
  const fake = await Order.find({ status: "delivered", paymentStatus: "unpaid" }).distinct("_id");
  await Review.deleteMany({ orderId: { $in: fake } });
  await Order.deleteMany({ _id: { $in: fake } });

  console.log(`Seeded ${listings.length} listings and ${orders.length} orders`);
};

seed()
  .then(async () => {
    await mongoose.disconnect();
    process.exit(0);
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });