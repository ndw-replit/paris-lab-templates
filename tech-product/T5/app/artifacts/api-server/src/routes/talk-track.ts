import { Router, type IRouter } from "express";
import {
  DraftTalkTrackBody,
  DraftTalkTrackResponse,
} from "@workspace/api-zod";
import {
  generateTalkTrack,
  TALK_TRACK_MODEL,
  TalkTrackError,
} from "../lib/talkTrack";

const router: IRouter = Router();

router.post("/talk-track/draft", async (req, res): Promise<void> => {
  const parsed = DraftTalkTrackBody.safeParse(req.body);
  if (!parsed.success) {
    req.log.warn({ errors: parsed.error.message }, "Invalid talk-track request");
    res.status(400).json({ error: "Invalid talk-track request." });
    return;
  }

  try {
    const talkTrack = await generateTalkTrack(parsed.data);
    res.json(
      DraftTalkTrackResponse.parse({
        talkTrack,
        language: parsed.data.language,
        model: TALK_TRACK_MODEL,
        generatedAt: new Date().toISOString(),
      }),
    );
  } catch (err) {
    req.log.error({ err }, "Talk-track drafting failed");
    const message =
      err instanceof TalkTrackError
        ? err.message
        : "The AI service could not draft the talk track. Please retry.";
    res.status(502).json({ error: message });
  }
});

export default router;
