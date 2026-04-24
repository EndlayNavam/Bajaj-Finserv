const EDGE_REGEX = /^[A-Z]->[A-Z]$/;

export class BadRequestError extends Error {
  constructor(message) {
    super(message);
    this.name = "BadRequestError";
    this.statusCode = 400;
  }
}

const createNode = () => ({
  children: [],
  hasParent: false
});

const getOrCreateNode = (graph, node) => {
  if (!graph.has(node)) {
    graph.set(node, createNode());
  }
  return graph.get(node);
};

const parseInputData = (input) => {
  if (!Array.isArray(input)) {
    throw new BadRequestError("Request body must contain a 'data' array.");
  }

  const invalidEntries = [];
  const duplicateEdges = [];
  const seenEdges = new Set();
  const duplicateEdgeSet = new Set();
  const acceptedChildOwner = new Map();
  const acceptedEdges = [];

  for (const rawEntry of input) {
    const normalized = typeof rawEntry === "string" ? rawEntry.trim() : "";
    const reportValue = typeof rawEntry === "string" ? normalized : String(rawEntry);

    if (!normalized || !EDGE_REGEX.test(normalized)) {
      invalidEntries.push(reportValue);
      continue;
    }

    const [parent, child] = normalized.split("->");

    if (parent === child) {
      invalidEntries.push(reportValue);
      continue;
    }

    if (seenEdges.has(normalized)) {
      if (!duplicateEdgeSet.has(normalized)) {
        duplicateEdgeSet.add(normalized);
        duplicateEdges.push(normalized);
      }
      continue;
    }

    seenEdges.add(normalized);

    if (acceptedChildOwner.has(child)) {
      continue;
    }

    acceptedChildOwner.set(child, parent);
    acceptedEdges.push([parent, child]);
  }

  return {
    acceptedEdges,
    invalidEntries,
    duplicateEdges
  };
};

const sortNodes = (nodes) => [...nodes].sort((a, b) => a.localeCompare(b));

const buildGraph = (edges) => {
  const graph = new Map();

  for (const [parent, child] of edges) {
    const parentNode = getOrCreateNode(graph, parent);
    const childNode = getOrCreateNode(graph, child);

    parentNode.children.push(child);
    childNode.hasParent = true;
  }

  for (const node of graph.values()) {
    node.children.sort((a, b) => a.localeCompare(b));
  }

  return graph;
};

const findComponents = (graph) => {
  const undirected = new Map();

  for (const [node, value] of graph.entries()) {
    if (!undirected.has(node)) {
      undirected.set(node, new Set());
    }
    for (const child of value.children) {
      if (!undirected.has(child)) {
        undirected.set(child, new Set());
      }
      undirected.get(node).add(child);
      undirected.get(child).add(node);
    }
  }

  const visited = new Set();
  const components = [];

  for (const node of undirected.keys()) {
    if (visited.has(node)) {
      continue;
    }

    const queue = [node];
    visited.add(node);
    const component = new Set();

    while (queue.length) {
      const current = queue.shift();
      component.add(current);

      for (const neighbor of sortNodes(undirected.get(current))) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          queue.push(neighbor);
        }
      }
    }

    components.push(component);
  }

  return components;
};

const pickRoot = (graph, componentNodes) => {
  const nodes = sortNodes(componentNodes);
  const roots = nodes.filter((node) => !graph.get(node).hasParent);
  if (roots.length) {
    return roots[0];
  }
  return nodes[0];
};

const hasCycleInComponent = (graph, componentSet) => {
  const state = new Map();
  for (const node of componentSet) {
    state.set(node, 0);
  }

  const visit = (node) => {
    state.set(node, 1);
    for (const child of graph.get(node).children) {
      if (!componentSet.has(child)) {
        continue;
      }
      const childState = state.get(child);
      if (childState === 1) {
        return true;
      }
      if (childState === 0 && visit(child)) {
        return true;
      }
    }
    state.set(node, 2);
    return false;
  };

  const nodes = sortNodes(componentSet);
  for (const node of nodes) {
    if (state.get(node) === 0 && visit(node)) {
      return true;
    }
  }
  return false;
};

const buildTreeAndDepth = (graph, root, componentSet) => {
  const dfs = (node) => {
    const children = graph
      .get(node)
      .children.filter((child) => componentSet.has(child))
      .sort((a, b) => a.localeCompare(b));

    if (!children.length) {
      return [{ [node]: {} }, 1];
    }

    const childTree = {};
    let maxDepth = 0;

    for (const child of children) {
      const [subTree, depth] = dfs(child);
      childTree[Object.keys(subTree)[0]] = Object.values(subTree)[0];
      maxDepth = Math.max(maxDepth, depth);
    }

    return [{ [node]: childTree }, maxDepth + 1];
  };

  return dfs(root);
};

export const processHierarchyInput = (input) => {
  const { acceptedEdges, invalidEntries, duplicateEdges } = parseInputData(input);
  const graph = buildGraph(acceptedEdges);
  const components = findComponents(graph);

  const hierarchies = [];
  let totalTrees = 0;
  let totalCycles = 0;
  let largestTreeRoot = "";
  let largestTreeDepth = 0;

  for (const componentSet of components) {
    const root = pickRoot(graph, componentSet);
    const cyclic = hasCycleInComponent(graph, componentSet);

    if (cyclic) {
      totalCycles += 1;
      hierarchies.push({
        root,
        tree: {},
        has_cycle: true
      });
      continue;
    }

    const [tree, depth] = buildTreeAndDepth(graph, root, componentSet);
    totalTrees += 1;

    if (
      depth > largestTreeDepth ||
      (depth === largestTreeDepth && (largestTreeRoot === "" || root.localeCompare(largestTreeRoot) < 0))
    ) {
      largestTreeDepth = depth;
      largestTreeRoot = root;
    }

    hierarchies.push({
      root,
      tree,
      depth
    });
  }

  return {
    hierarchies,
    invalid_entries: invalidEntries,
    duplicate_edges: duplicateEdges,
    summary: {
      total_trees: totalTrees,
      total_cycles: totalCycles,
      largest_tree_root: largestTreeRoot
    }
  };
};

