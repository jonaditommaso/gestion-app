import { NEXT_PUBLIC_APP_URL, STRIPE_SECRET_KEY } from "@/config";
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { Stripe } from 'stripe'
import { sessionMiddleware } from "@/lib/session-middleware";
import { priceSchema } from "../schemas";

const app = new Hono()

    //? esto lista mis productos, para mapearlos directamente en pricing, pero por ahora lo voy a dejar como esta.
    // .get('/stripe', async () => {
    //     const stripe = new Stripe(STRIPE_SECRET_KEY);
    //     const prices = await stripe.prices.list();

    //     return NextResponse.json(prices.data)
    // })



    .post(
        '/stripe',
        sessionMiddleware,
        zValidator('json', priceSchema),
        async ctx => {
            const user = ctx.get('user');
            const { plan, billing, company, allowExistingOrganization } = ctx.req.valid('json');

            const stripe = new Stripe(STRIPE_SECRET_KEY);

            const products = await stripe.products.list()

            const product = products.data.find(prod => prod.metadata.plan === plan);

            if (!product?.default_price) {
                return ctx.json({ error: 'There is no plan' }, 400)
            }

            const session = await stripe.checkout.sessions.create({
                mode: 'subscription',
                payment_method_types: ['card'],
                client_reference_id: user.$id,
                metadata: {
                    flow: 'onboarding',
                    plan,
                    billing,
                    userId: user.$id,
                    company,
                    allowExistingOrganization: allowExistingOrganization ? 'true' : 'false',
                },
                subscription_data: {
                    metadata: {
                        flow: 'onboarding',
                        plan,
                        billing,
                        userId: user.$id,
                        allowExistingOrganization: allowExistingOrganization ? 'true' : 'false',
                    },
                },
                line_items: [{
                    price: product?.default_price.toString(),
                    quantity: 1
                }],
                success_url: `${NEXT_PUBLIC_APP_URL}/onboarding?plan=${plan}&billing=${billing}&company=${encodeURIComponent(company)}&paid=true&allow_existing=${allowExistingOrganization ? 'true' : 'false'}&session_id={CHECKOUT_SESSION_ID}`,
                cancel_url: `${NEXT_PUBLIC_APP_URL}/pricing`,
            });

            return ctx.json({ url: session.url })
        }
    )

export default app;