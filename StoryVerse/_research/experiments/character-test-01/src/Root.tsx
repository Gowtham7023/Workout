import React from "react";
import { Composition } from "remotion";
import { SchoolShort, SCHOOL_FRAMES, LabShort } from "./videos/school/School";
import { CharSheet, SHEET_W, SHEET_H } from "./videos/school/char/sheet";

export const Root: React.FC = () => (
  <>
    <Composition id="SchoolShort" component={SchoolShort} durationInFrames={SCHOOL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="CharLab" component={LabShort} durationInFrames={300} fps={30} width={1080} height={1920} />
    <Composition id="CharSheet" component={CharSheet} durationInFrames={300} fps={30} width={SHEET_W} height={SHEET_H} />
  </>
);
