import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { jwt } from "better-auth/plugins";
import { MongoClient, ObjectId } from "mongodb";
import { env } from "../config/env.js";

const client = new MongoClient(env.DATABASE_URL);
const db = client.db();

const passwordRule = /^(?=.*[a-z])(?=.*[A-Z]).{6,}$/;

export const auth = betterAuth({
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: [env.CLIENT_URL],
    database: mongodbAdapter(db, { client }),
    emailAndPassword: { enabled: true, minPasswordLength: 6 },

    user: {
        modelName: "users",
        fields: { image: "profileImage" },
        additionalFields: {
            accountType: { type: "string", required: false, defaultValue: "buy" },
            role: { type: "string", required: false, defaultValue: "user", input: false },
            sellerStatus: { type: "string", required: false, input: false },
            isBanned: { type: "boolean", required: false, defaultValue: false, input: false },
            phone: { type: "string", required: false },
            address: { type: "string", required: false },
            businessName: { type: "string", required: false },
            businessDescription: { type: "string", required: false },
        },
    },

    hooks: {
        before: createAuthMiddleware(async (ctx) => {
            const passwordPaths = ["/sign-up/email", "/change-password", "/reset-password"];

            if (passwordPaths.includes(ctx.path)) {
                const password = ctx.body?.password ?? ctx.body?.newPassword;

                if (!passwordRule.test(password ?? "")) {
                    throw new APIError("BAD_REQUEST", {
                        message: "Password needs 6+ characters with an uppercase and a lowercase letter",
                    });
                }
            }

            const { accountType } = ctx.body ?? {};

            if (accountType !== undefined && !["buy", "sell"].includes(accountType)) {
                throw new APIError("BAD_REQUEST", { message: "accountType must be buy or sell" });
            }
        }),
    },

    databaseHooks: {
        user: {
            create: {
                before: async (user) => {
                    const isSeller = user.accountType === "sell";

                    return {
                        data: {
                            ...user,
                            role: isSeller ? "seller" : "user",
                            sellerStatus: isSeller ? "pending" : null,
                        },
                    };
                },
            },
        },
        session: {
            create: {
                before: async (session) => {
                    const user = await db
                        .collection("users")
                        .findOne({ _id: new ObjectId(session.userId) });

                    if (user?.isBanned) {
                        throw new APIError("FORBIDDEN", { message: "Your account has been banned" });
                    }
                },
            },
        },
    },

    plugins: [
        jwt({
            jwt: {
                issuer: env.BETTER_AUTH_URL,
                audience: env.BETTER_AUTH_URL,
                expirationTime: "15m",
                definePayload: ({ user }) => ({
                    id: user.id,
                    email: user.email,
                    role: user.role,
                    sellerStatus: user.sellerStatus,
                }),
            },
        }),
    ],
});