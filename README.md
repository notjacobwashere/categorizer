# Categorizer

Add named submenus to the Vencord Toolbox in Discord’s title bar. Open **Customize Toolbox…** at the bottom of the Toolbox to add, rename, remove, and reorder categories. Search enabled plugins and choose a destination next to each one. The category panel previews its assigned plugins as you edit. Select **Save layout** to apply the changes.

Assigned plugins bring their Toolbox actions and native quick settings with them. Plugins without quick settings get an **Open Settings** shortcut. Removing a category returns its plugins to their usual Toolbox locations. Disabled plugins disappear from the menu and return to their category when re-enabled.

## Install from source

The package includes a Vencord user plugin and a small source patch for the built-in Toolbox. It targets the Toolbox source in Vencord revision `d07030c`. Use a checkout with your existing custom plugins if you want to keep them in the build.

1. Copy the included `categorizer` folder to `src/userplugins/categorizer` in your Vencord checkout.
2. In the checkout, run `git apply --ignore-whitespace --check "C:/path/to/Categorizer/toolbox.patch"` to verify that the Toolbox source matches.
3. Run `git apply --ignore-whitespace "C:/path/to/Categorizer/toolbox.patch"`.
4. Rebuild and deploy Vencord using your usual source-build workflow. See the [Vencord source installation guide](https://docs.vencord.dev/installing/custom-plugins/).
5. In Discord, enable **VencordToolbox** and **Categorizer** in **Vencord → Plugins**. Restart Discord if prompted.

To uninstall from the source checkout, reverse the patch with `git apply --ignore-whitespace -R`, remove the `src/userplugins/categorizer` folder, and rebuild.
