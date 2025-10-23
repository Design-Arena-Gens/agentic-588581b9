"use client";
import dynamic from "next/dynamic";
import HUD from "../components/HUD";

const FlightScene = dynamic(() => import("../components/FlightScene"), { ssr: false });

export default function Page() {
  return (
    <>
      <FlightScene />
      <HUD />
    </>
  );
}
