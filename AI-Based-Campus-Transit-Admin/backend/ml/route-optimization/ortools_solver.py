import json
import sys

def greedy_order(durations):
    n = len(durations)
    visited = {0}
    order = [0]
    while len(order) < n:
        last = order[-1]
        best = None
        best_cost = 10**9
        for i in range(n):
            if i in visited:
                continue
            cost = durations[last][i] if i < len(durations[last]) else 10**6
            if cost < best_cost:
                best_cost = cost
                best = i
        if best is None:
            break
        visited.add(best)
        order.append(best)
    return order

def solve_with_ortools(data):
    try:
        from ortools.constraint_solver import pywrapcp, routing_enums_pb2  # type: ignore
    except Exception:
        return {"order": greedy_order(data["durations"]), "solver": "python-greedy-no-ortools"}

    durations = data["durations"]
    n = len(durations)
    manager = pywrapcp.RoutingIndexManager(n, 1, 0)
    routing = pywrapcp.RoutingModel(manager)

    def transit_cb(from_index, to_index):
        f = manager.IndexToNode(from_index)
        t = manager.IndexToNode(to_index)
        return int(durations[f][t])

    transit_idx = routing.RegisterTransitCallback(transit_cb)
    routing.SetArcCostEvaluatorOfAllVehicles(transit_idx)

    search_parameters = pywrapcp.DefaultRoutingSearchParameters()
    search_parameters.first_solution_strategy = routing_enums_pb2.FirstSolutionStrategy.PATH_CHEAPEST_ARC
    assignment = routing.SolveWithParameters(search_parameters)

    if not assignment:
        return {"order": greedy_order(durations), "solver": "python-greedy-no-solution"}

    order = []
    index = routing.Start(0)
    while not routing.IsEnd(index):
        order.append(manager.IndexToNode(index))
        index = assignment.Value(routing.NextVar(index))

    return {"order": order, "solver": "python-ortools"}

def main():
    input_path = sys.argv[1]
    output_path = sys.argv[2]
    with open(input_path, "r", encoding="utf-8") as f:
        data = json.load(f)
    result = solve_with_ortools(data)
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(result, f)

if __name__ == "__main__":
    main()
