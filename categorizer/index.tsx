/*
 * Vencord, a Discord client mod
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { isPluginEnabled, plugins } from "@api/PluginManager";
import { definePluginSettings } from "@api/Settings";
import ErrorBoundary from "@components/ErrorBoundary";
import { openPluginModal } from "@components/settings";
import definePlugin from "@utils/types";
import type { RenderModalProps } from "@vencord/discord-types";
import { Menu, Modal, openModal, useState } from "@webpack/common";
import type { ReactNode } from "react";

type Category = { id: string; name: string; };
type Layout = { categories: Category[]; assignments: Record<string, string>; };

const emptyLayout: Layout = { categories: [], assignments: {} };
const settings = definePluginSettings({}).withPrivateSettings<{ layout?: Layout; }>();

export function getLayout() {
    return isPluginEnabled("Categorizer") ? settings.store.layout ?? emptyLayout : emptyLayout;
}

const LayoutEditor = ErrorBoundary.wrap(function LayoutEditor(props: RenderModalProps) {
    const [layout, setLayout] = useState(() => getLayout());
    const [name, setName] = useState("");
    const [search, setSearch] = useState("");
    const [renaming, setRenaming] = useState("");
    const { categories, assignments } = layout;
    const available = Object.values(plugins)
        .filter(plugin => !plugin.required && plugin.name !== "Categorizer" && !plugin.name.endsWith("API") && isPluginEnabled(plugin.name))
        .sort((a, b) => a.name.localeCompare(b.name));
    const query = search.trim().toLowerCase();
    const visible = available.filter(plugin => plugin.name.toLowerCase().includes(query));
    const validName = name.trim();
    const duplicate = categories.some(category => category.id !== renaming && category.name.toLowerCase() === validName.toLowerCase());

    function saveName() {
        if (!validName || duplicate) return;
        const next = renaming
            ? categories.map(category => category.id === renaming ? { ...category, name: validName } : category)
            : [...categories, { id: crypto.randomUUID(), name: validName }];
        setLayout({ ...layout, categories: next });
        setName("");
        setRenaming("");
    }

    function move(index: number, offset: number) {
        const next = [...categories];
        [next[index], next[index + offset]] = [next[index + offset], next[index]];
        setLayout({ ...layout, categories: next });
    }

    function remove(id: string) {
        setLayout({
            categories: categories.filter(category => category.id !== id),
            assignments: Object.fromEntries(Object.entries(assignments).filter(([, category]) => category !== id))
        });
        if (renaming === id) {
            setName("");
            setRenaming("");
        }
    }

    function assign(plugin: string, id: string) {
        const next = { ...assignments };
        if (id) next[plugin] = id;
        else delete next[plugin];
        setLayout({ ...layout, assignments: next });
    }

    return (
        <Modal {...props} title="Customize Toolbox" subtitle="Group plugin actions and settings into categories." size="lg">
            <div className="vc-categorizer">
                <section aria-label="Categories">
                    <h3>Categories</h3>
                    <form className="vc-categorizer-name" onSubmit={event => { event.preventDefault(); saveName(); }}>
                        <input aria-label={renaming ? "Rename category" : "New category name"} placeholder="Category name"
                            maxLength={32} value={name} onChange={event => setName(event.currentTarget.value)} />
                        <button type="submit" disabled={!validName || duplicate}>{renaming ? "Rename" : "+ Add"}</button>
                        {renaming && (
                            <button type="button" onClick={() => { setName(""); setRenaming(""); }}>Cancel</button>
                        )}
                    </form>
                    {duplicate && <p role="status">A category already uses that name.</p>}
                    <div className="vc-categorizer-list">
                        {!categories.length && <p>Add a category to start organizing your Toolbox.</p>}
                        {categories.map(({ id, name }, index) => (
                            <div className="vc-categorizer-category" key={id}>
                                <strong>{name}</strong>
                                <div className="vc-categorizer-order">
                                    <button type="button" aria-label={`Move ${name} up`} disabled={index === 0} onClick={() => move(index, -1)}>↑</button>
                                    <button type="button" aria-label={`Move ${name} down`} disabled={index === categories.length - 1} onClick={() => move(index, 1)}>↓</button>
                                    <button type="button" aria-label={`Rename ${name}`} onClick={() => { setRenaming(id); setName(name); }}>Edit</button>
                                    <button type="button" className="vc-categorizer-remove" aria-label={`Remove ${name}`} onClick={() => remove(id)}>×</button>
                                </div>
                                <small>{available.filter(plugin => assignments[plugin.name] === id).map(plugin => plugin.name).join(", ") || "Empty"}</small>
                            </div>
                        ))}
                    </div>
                </section>
                <section aria-label="Plugin assignments">
                    <h3>Enabled plugins</h3>
                    <input type="search" aria-label="Search plugins" placeholder="Search plugins…" value={search}
                        onChange={event => setSearch(event.currentTarget.value)} />
                    <div className="vc-categorizer-list">
                        {!visible.length && <p>{query ? "No matching plugins." : "No enabled plugins to organize."}</p>}
                        {visible.map(plugin => (
                            <div className="vc-categorizer-plugin" key={plugin.name}>
                                <div><strong>{plugin.name}</strong><small>{plugin.toolboxActions ? "Toolbox actions & settings" : "Settings"}</small></div>
                                <select aria-label={`Category for ${plugin.name}`} disabled={!categories.length}
                                    value={assignments[plugin.name] ?? ""} onChange={event => assign(plugin.name, event.currentTarget.value)}>
                                    <option value="">Uncategorized</option>
                                    {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
                                </select>
                            </div>
                        ))}
                    </div>
                </section>
                <footer>
                    <button type="button" onClick={props.onClose}>Cancel</button>
                    <button type="button" className="vc-categorizer-save"
                        onClick={() => { settings.store.layout = layout; props.onClose(); }}>Save layout</button>
                </footer>
            </div>
        </Modal>
    );
}, { noop: false });

export function renderCategories(
    layout: Layout,
    settingsMenus: Map<string, ReactNode>,
    actionMenus: Map<string, ReactNode>
) {
    return layout.categories.map(category => {
        const members = Object.entries(layout.assignments)
            .filter(([name, id]) => id === category.id && plugins[name] && isPluginEnabled(name))
            .map(([name]) => name)
            .sort((a, b) => a.localeCompare(b));

        return (
            <Menu.MenuItem key={category.id} id={`categorizer-${category.id}`} label={category.name} disabled={!members.length}>
                {members.map(name => (
                    <Menu.MenuItem key={name} id={`categorizer-plugin-${name}`} label={name} action={() => openPluginModal(plugins[name])}>
                        {actionMenus.get(name)}
                        {settingsMenus.get(name) ?? (
                            <Menu.MenuItem id={`categorizer-settings-${name}`} label="Open Settings" action={() => openPluginModal(plugins[name])} />
                        )}
                    </Menu.MenuItem>
                ))}
            </Menu.MenuItem>
        );
    });
}

export function openLayoutEditor() {
    openModal(props => <LayoutEditor {...props} />);
}

export default definePlugin({
    name: "Categorizer",
    description: "Organize plugin actions and settings into categories in the Vencord Toolbox.",
    authors: [{ name: "notjacobwashere", id: 0n }],
    dependencies: ["VencordToolbox"],
    settings
});

