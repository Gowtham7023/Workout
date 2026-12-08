import React from "react";
import { Composition } from "remotion";
import { SchoolShort, SCHOOL_FRAMES } from "./videos/school/School";

export const Root: React.FC = () => (
  <Composition id="SchoolShort" component={SchoolShort} durationInFrames={SCHOOL_FRAMES} fps={30} width={1080} height={1920} />
);
