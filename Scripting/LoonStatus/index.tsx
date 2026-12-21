import { Script, Widget } from "scripting"

async function run() {
  try {
    await Widget.preview({ family: "systemMedium" })
  } catch (e) {
    console.log("preview error: " + String(e))
  }
  Script.exit()
}

run()
