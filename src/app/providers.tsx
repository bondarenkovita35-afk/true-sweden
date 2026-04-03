"use client";

import React from "react";
import { OrderProvider } from "../components/order/OrderProvider";

export default function Providers({ children }: { children: React.ReactNode }) {
  return <OrderProvider>{children}</OrderProvider>;
}