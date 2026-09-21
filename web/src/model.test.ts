import { describe, expect, it } from "vitest";
import { graphForStatement, layout, mergeGraph } from "./model";
import type { Graph, Resource } from "./model";
const resource = (id: string): Resource => ({
  id,
  label: id,
  types: [],
  degree: 1,
  is_class: false,
});
const graph: Graph = {
  nodes: [resource("a"), resource("b")],
  edges: [
    {
      id: "e0",
      source: "a",
      target: "b",
      predicate: "p",
      label: "p",
      graph: "g",
    },
  ],
  total: 2,
  truncated: false,
};
describe("graph exploration", () => {
  it("keeps existing positions exactly when expanding a neighborhood", () => {
    const original = layout(graph);
    const added: Graph = {
      ...graph,
      nodes: [...graph.nodes, resource("c")],
      edges: [
        ...graph.edges,
        {
          id: "e1",
          source: "b",
          target: "c",
          predicate: "p",
          label: "p",
          graph: "g",
        },
      ],
    };
    const expanded = layout(added, original);
    expect(expanded.a).toEqual(original.a);
    expect(expanded.b).toEqual(original.b);
    expect(Number.isFinite(expanded.c.x)).toBe(true);
    expect(expanded.c).not.toEqual(expanded.b);
  });
  it("deduplicates identical quads even when endpoint cache indices change", () => {
    const merged = mergeGraph(graph, {
      ...graph,
      edges: [{ ...graph.edges[0], id: "e42" }],
    });
    expect(merged.edges).toHaveLength(1);
    const named = mergeGraph(graph, {
      ...graph,
      edges: [{ ...graph.edges[0], graph: "other" }],
    });
    expect(named.edges).toHaveLength(2);
  });
  it("bounds rendering without adding edges to omitted nodes", () => {
    const large = {
      nodes: Array.from({ length: 230 }, (_, i) => resource(String(i))),
      edges: [],
      total: 230,
      truncated: false,
    };
    const merged = mergeGraph(graph, large);
    expect(merged.nodes).toHaveLength(200);
    expect(merged.truncated).toBe(true);
  });
  it("distinguishes a full canvas from omitted results and retains partial-state warnings", () => {
    const full: Graph = {
      nodes: Array.from({ length: 200 }, (_, i) => resource(String(i))),
      edges: [],
      total: 200,
      truncated: false,
    };
    expect(mergeGraph(full, full).truncated).toBe(false);
    expect(mergeGraph({ ...graph, truncated: true }, graph).truncated).toBe(
      true,
    );
  });
  it("produces a repeatable layout", () => {
    expect(layout(graph)).toEqual(layout(graph));
  });
  it("keeps only one predicate statement from its named graph", () => {
    const page: Graph = {
      nodes: [resource("a"), resource("b"), resource("c")],
      edges: [
        {
          id: "one",
          source: "a",
          target: "b",
          predicate: "p",
          label: "p",
          graph: "g1",
        },
        {
          id: "two",
          source: "a",
          target: "b",
          predicate: "p",
          label: "p",
          graph: "g2",
        },
        {
          id: "three",
          source: "a",
          target: "c",
          predicate: "q",
          label: "q",
          graph: "g1",
        },
      ],
      total: 3,
      truncated: false,
    };

    const result = graphForStatement(page, {
      subject: "a",
      predicate: "p",
      object: { kind: "uri", value: "b" },
      graph: "g2",
    });

    expect(result.nodes.map((node) => node.id)).toEqual(["a", "b"]);
    expect(result.edges.map((edge) => edge.id)).toEqual(["two"]);
    expect(result.truncated).toBe(false);
  });
});
