"use client";
import { useState } from "react";
import { Confirm, PageHead } from "../shell";
import { Actions, Button, Card } from "../ui";
import { download, post, useWorkspace } from "../workspace";

export function Settings() {
  const { user, data, setData, say } = useWorkspace(),
    [asking, setAsking] = useState(false),
    action = user.demo ? "Reset demo" : "Erase workspace";

  async function reset() {
    try {
      setData(await (await post("reset")).json());
      say(user.demo ? "Demo reset" : "Workspace erased");
    } catch {
      say("Could not reset. Check that the app is still running.");
    }
  }

  return (
    <>
      <PageHead title="Settings" about="Your data on this computer" />
      <Card
        title="Your data"
        about={
          "Everything is stored on this computer, without encryption." +
          (user.demo ? " Demo profiles are shared by everyone who uses it." : "")
        }
      >
        <Actions>
          <Button
            onClick={() =>
              download(
                new Blob([JSON.stringify(data, null, 2)], {
                  type: "application/json",
                }),
                "surepath.json",
              )
            }
          >
            Export records
          </Button>
          <Button variant="ghost" onClick={() => setAsking(true)}>
            {action}
          </Button>
        </Actions>
      </Card>
      {asking && (
        <Confirm
          title={action + "?"}
          text="This removes all documents, plans and history in this workspace. It cannot be undone."
          action={action}
          onConfirm={reset}
          close={() => setAsking(false)}
        />
      )}
    </>
  );
}
