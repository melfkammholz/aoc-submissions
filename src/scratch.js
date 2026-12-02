const MEDIA = "https://cdn.jsdelivr.net/npm/@blockdia/scratch-blocks@0.2.1/media/";
const RUN_URL = "https://turbowarp.org/editor?project_url=";

let workspace = null;
let resizeHandler = null;

function targetXml(stage, target) {
  const variables = Object.values({ ...stage.variables, ...target.variables });
  const variableXml = variables.map((variable) => variable.toXML()).join("");
  return `<xml><variables>${variableXml}</variables>${target.blocks.toXML(
    target.comments
  )}</xml>`;
}

function render(preview, vm, url) {
  const stage = vm.runtime.getTargetForStage();
  const targets = vm.runtime.targets
    .filter((target) => target.blocks.getScripts().length > 0)
    .map((target) => ({
      label: target.isStage ? "Stage" : target.getName(),
      xml: targetXml(stage, target),
    }));

  preview.textContent = "";
  if (targets.length === 0) {
    const message = document.createElement("p");
    message.className = "text-center text-muted p-4";
    message.textContent = "This Scratch project does not contain any code.";
    preview.append(message);
    return;
  }

  const toolbar = document.createElement("div");
  toolbar.className = "d-flex flex-wrap align-items-center gap-2 mb-3";

  const tabs = document.createElement("div");
  tabs.className = "d-flex flex-wrap gap-1 flex-grow-1";
  tabs.setAttribute("role", "tablist");

  const runLink = document.createElement("a");
  runLink.className = "btn btn-sm btn-primary";
  runLink.textContent = "Run in Turbo Warp";
  runLink.target = "_blank";
  runLink.rel = "noopener noreferrer";
  runLink.href = RUN_URL + url;

  const workspaceElement = document.createElement("div");
  workspaceElement.className = "scratch-workspace border rounded";

  toolbar.append(tabs, runLink);
  preview.append(toolbar, workspaceElement);

  workspace = Blockly.inject(workspaceElement, {
    readOnly: true,
    scrollbars: true,
    media: MEDIA,
    zoom: { controls: false, wheel: true },
  });

  resizeHandler = () => Blockly.svgResize(workspace);
  window.addEventListener("resize", resizeHandler);

  const buttons = targets.map((target) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn btn-sm btn-outline-secondary";
    button.setAttribute("role", "tab");
    button.textContent = target.label;
    button.addEventListener("click", () => selectTarget(target, button));
    tabs.append(button);
    return button;
  });

  function selectTarget(target, activeButton) {
    buttons.forEach((button) => {
      button.classList.toggle("active", button === activeButton);
      button.setAttribute(
        "aria-selected",
        button === activeButton ? "true" : "false"
      );
    });
    try {
      Blockly.Xml.clearWorkspaceAndLoadFromXml(
        Blockly.Xml.textToDom(target.xml),
        workspace
      );
      Blockly.svgResize(workspace);
      const firstBlock = workspace.getTopBlocks(true)[0];
      if (firstBlock) {
        workspace.centerOnBlock(firstBlock.id);
      }
    } catch (error) {
      console.error("Could not render Scratch code", error);
    }
  }

  selectTarget(targets[0], buttons[0]);
}

export function disposeScratchPreview() {
  window.removeEventListener("resize", resizeHandler);
  workspace?.dispose();
  workspace = resizeHandler = null;
}

/** Loads an sb3 file and displays its code in the #preview element. */
export async function showScratchSolution(url) {
  const preview = document.getElementById("preview");
  disposeScratchPreview();
  preview.textContent = "";

  const loading = document.createElement("p");
  loading.className = "text-center text-muted p-4";
  loading.textContent = "Loading Scratch project...";
  preview.append(loading);

  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error("No solution yet");
    }
    const vm = new Scaffolding.Packages.VM();
    await vm.loadProject(await response.arrayBuffer());
    if (loading.isConnected) {
      render(preview, vm, url);
    }
  } catch (error) {
    if (loading.isConnected) {
      loading.textContent = error.message;
      loading.className = "text-center text-danger p-4";
    }
  }
}
