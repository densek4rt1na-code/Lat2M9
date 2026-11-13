<?php

namespace App\Modules\Harvest\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Harvest\Models\Harvest;
use App\Modules\Harvest\Requests\StoreHarvestRequest;
use App\Modules\Harvest\Requests\UpdateHarvestRequest;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class HarvestController extends Controller
{
    public function index(Request $request)
    {
        $query = Harvest::with('farmer')->latest();

        if (Auth::user()->isPetani() && !$request->has('all')) {
            $query->where('farmer_id', Auth::id());
        }

        if ($request->filled('search')) {
            $query->where('commodity', 'like', '%' . $request->search . '%');
        }

        if ($request->filled('grade')) {
            $query->where('grade', $request->grade);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        $harvests = $query->paginate(8)->withQueryString();

        return Inertia::render('Harvest/Index', [
            'harvests' => $harvests,
            'filters' => $request->only(['search', 'grade', 'status', 'all']),
        ]);
    }

    public function create()
    {
        $query = Harvest::with('farmer')->latest();
        if (Auth::user()->isPetani()) {
            $query->where('farmer_id', Auth::id());
        }
        $harvests = $query->paginate(8);

        return Inertia::render('Harvest/Index', [
            'harvests' => $harvests,
            'openCreate' => true,
        ]);
    }

    public function store(StoreHarvestRequest $request)
    {
        $data = $request->validated();
        $data['farmer_id'] = Auth::id();
        $data['marketing_channel'] = Harvest::determineMarketingChannel($data['grade']);

        if ($request->hasFile('photo')) {
            $data['photo_path'] = $request->file('photo')->store('harvests', 'public');
        }

        $data['status'] = 'tersedia';

        Harvest::create($data);

        return redirect()->route('harvests.index')
            ->with('success', 'Data hasil panen ' . $data['commodity'] . ' berhasil ditambahkan!');
    }

    public function show(Harvest $harvest)
    {
        $harvest->load('farmer');
        $query = Harvest::with('farmer')->latest();
        if (Auth::user()->isPetani()) {
            $query->where('farmer_id', Auth::id());
        }
        $harvests = $query->paginate(8);

        return Inertia::render('Harvest/Index', [
            'harvests' => $harvests,
            'selectedHarvest' => $harvest,
        ]);
    }

    public function edit(Harvest $harvest)
    {
        if (Auth::user()->isPetani() && $harvest->farmer_id !== Auth::id()) {
            abort(403, 'Anda tidak memiliki hak untuk mengedit data hasil panen ini.');
        }

        $harvest->load('farmer');
        $query = Harvest::with('farmer')->latest();
        if (Auth::user()->isPetani()) {
            $query->where('farmer_id', Auth::id());
        }
        $harvests = $query->paginate(8);

        return Inertia::render('Harvest/Index', [
            'harvests' => $harvests,
            'selectedHarvest' => $harvest,
            'openEdit' => true,
        ]);
    }

    public function update(UpdateHarvestRequest $request, Harvest $harvest)
    {
        if (Auth::user()->isPetani() && $harvest->farmer_id !== Auth::id()) {
            abort(403, 'Anda tidak memiliki hak untuk mengubah data ini.');
        }

        $data = $request->validated();
        $data['marketing_channel'] = Harvest::determineMarketingChannel($data['grade']);

        if ($request->hasFile('photo')) {
            if ($harvest->photo_path && Storage::disk('public')->exists($harvest->photo_path)) {
                Storage::disk('public')->delete($harvest->photo_path);
            }
            $data['photo_path'] = $request->file('photo')->store('harvests', 'public');
        }

        $harvest->update($data);

        return redirect()->route('harvests.index')
            ->with('success', 'Data hasil panen ' . $harvest->commodity . ' berhasil diperbarui!');
    }

    public function destroy(Harvest $harvest)
    {
        if (Auth::user()->isPetani() && $harvest->farmer_id !== Auth::id()) {
            abort(403, 'Anda tidak memiliki hak untuk menghapus data ini.');
        }

        $commodityName = $harvest->commodity;

        if ($harvest->photo_path && Storage::disk('public')->exists($harvest->photo_path)) {
            Storage::disk('public')->delete($harvest->photo_path);
        }

        $harvest->delete();

        return redirect()->route('harvests.index')
            ->with('success', 'Data hasil panen ' . $commodityName . ' dan file foto terkait berhasil dihapus dari storage!');
    }
}
