<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\StoreHarvestApiRequest;
use App\Http\Requests\Api\UpdateHarvestApiRequest;
use App\Modules\Harvest\Models\Harvest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class HarvestApiController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Harvest::with('farmer:id,name,email,phone')
            ->when($request->filled('grade'), fn ($q) => $q->where('grade', $request->query('grade')))
            ->when($request->filled('search'), function ($q) use ($request) {
                $term = $request->query('search');
                $q->where(function ($sub) use ($term) {
                    $sub->where('commodity', 'like', "%{$term}%")
                        ->orWhere('variety', 'like', "%{$term}%")
                        ->orWhere('description', 'like', "%{$term}%");
                });
            })
            ->latest();

        return response()->json($query->get());
    }

    public function show(int|string $id): JsonResponse
    {
        $harvest = $this->findHarvest($id);
        $harvest->load('farmer:id,name,email,phone');

        return response()->json($harvest);
    }

    public function store(StoreHarvestApiRequest $request): JsonResponse
    {
        $data = $request->safe()->except(['file']);
        $data['marketing_channel'] = Harvest::determineMarketingChannel($data['grade']);

        if ($request->hasFile('file')) {
            $data = array_merge($data, $this->storeFile($request->file('file')));
        }

        $harvest = $request->user()->harvests()->create($data);

        return response()->json($harvest, 201);
    }

    public function update(UpdateHarvestApiRequest $request, int|string $id): JsonResponse
    {
        $harvest = $this->findOwnedHarvest($request, $id);
        $data = $request->safe()->except(['file', 'remove_file']);

        if (isset($data['grade'])) {
            $data['marketing_channel'] = Harvest::determineMarketingChannel($data['grade']);
        }

        if ($request->hasFile('file')) {
            $this->deleteFile($harvest);
            $data = array_merge($data, $this->storeFile($request->file('file')));
        } elseif ($request->boolean('remove_file')) {
            $this->deleteFile($harvest);
            $data['photo_path'] = null;
            $data['file_name'] = null;
        }

        $harvest->update($data);

        return response()->json($harvest);
    }

    public function destroy(Request $request, int|string $id): JsonResponse
    {
        $harvest = $this->findOwnedHarvest($request, $id);
        $this->deleteFile($harvest);
        $harvest->delete();

        return response()->json(['message' => 'Data panen berhasil dihapus']);
    }

    public function file(int|string $id): StreamedResponse
    {
        $harvest = $this->findHarvest($id);

        if (! $harvest->photo_path || ! Storage::disk('local')->exists($harvest->photo_path)) {
            abort(404, 'File tidak ditemukan');
        }

        return Storage::disk('local')->response(
            $harvest->photo_path,
            $harvest->file_name ?? basename($harvest->photo_path),
            [],
            'inline'
        );
    }

    private function findHarvest(int|string $id): Harvest
    {
        $harvest = Harvest::find($id);

        if (! $harvest) {
            abort(404, 'Data panen tidak ditemukan');
        }

        return $harvest;
    }

    private function findOwnedHarvest(Request $request, int|string $id): Harvest
    {
        $harvest = $this->findHarvest($id);

        if ($harvest->farmer_id !== $request->user()->id) {
            abort(403, 'Anda tidak memiliki izin untuk mengubah data panen ini');
        }

        return $harvest;
    }

    private function storeFile(UploadedFile $file): array
    {
        return [
            'photo_path' => $file->store('harvests', 'local'),
            'file_name' => $file->getClientOriginalName(),
        ];
    }

    private function deleteFile(Harvest $harvest): void
    {
        if ($harvest->photo_path && Storage::disk('local')->exists($harvest->photo_path)) {
            Storage::disk('local')->delete($harvest->photo_path);
        }
    }
}
