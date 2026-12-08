import React from "react";
import { Composition } from "remotion";
import { SchoolShort, SCHOOL_FRAMES, LabShort } from "./videos/school/School";
import { CharSheet, SHEET_W, SHEET_H } from "./videos/school/char/sheet";
import { KitSheet, KS_W, KS_H } from "./videos/school/kit/sheet";
import { EnvScene, EnvSheet } from "./env/scene/EnvView";

export const Root: React.FC = () => (
  <>
    <Composition id="SchoolShort" component={SchoolShort} durationInFrames={SCHOOL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="CharLab" component={LabShort} durationInFrames={300} fps={30} width={1080} height={1920} />
    <Composition id="KitSheet" component={KitSheet} durationInFrames={300} fps={30} width={KS_W} height={KS_H} />
    <Composition id="EnvScene" component={EnvScene} durationInFrames={600} fps={30} width={1080} height={1920} />
    <Composition id="EnvSheet" component={EnvSheet} durationInFrames={600} fps={30} width={1080} height={1080} />
    <Composition id="CharSheet" component={CharSheet} durationInFrames={300} fps={30} width={SHEET_W} height={SHEET_H} />
  </>
);
