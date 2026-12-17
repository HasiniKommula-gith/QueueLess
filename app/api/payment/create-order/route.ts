import { NextResponse } from "next/server";
import Razorpay from "razorpay";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function POST(req: Request) {
  try {
    const { slug, name, device } = await req.json();
    const cleanName = String(name ?? "").trim().slice(0, 40);
    if (!slug || !cleanName) {
      return NextResponse.json({ error: "Please enter your name" }, { status: 400 });
    }

    // checks: shop exists, open, not full, not already in queue
    const { data: biz, error } = await supabaseAdmin.rpc("prepare_paid_join", {
      p_slug: slug,
      p_device: device ?? null,
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    // the SERVER decides the amount (in paise: ₹1 = 100)
    const amount = biz.join_fee * 100;
    const rzp = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID!,
      key_secret: process.env.RAZORPAY_KEY_SECRET!,
    });
    const order = await rzp.orders.create({
      amount,
      currency: "INR",
      receipt: `q_${Date.now()}`,
    });

    const { error: saveError } = await supabaseAdmin.from("payments").insert({
      business_id: biz.id,
      order_id: order.id,
      amount,
      name: cleanName,
      device_id: device ?? null,
    });
    if (saveError) {
      return NextResponse.json({ error: "Could not save the order" }, { status: 500 });
    }

    return NextResponse.json({
      orderId: order.id,
      amount,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch {
    return NextResponse.json({ error: "Could not start the payment" }, { status: 500 });
  }
}