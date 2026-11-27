<?php

namespace Tests\Feature\Api;

use App\Models\User;
use App\Modules\Harvest\Models\Harvest;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class HarvestApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_can_register_new_user_via_api(): void
    {
        $response = $this->postJson('/api/auth/register', [
            'name' => 'Budi Santoso',
            'email' => 'budi.santoso@lembangfresh.test',
            'password' => 'password123',
            'role' => 'petani',
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('message', 'Registrasi berhasil')
            ->assertJsonPath('user.email', 'budi.santoso@lembangfresh.test');

        $this->assertDatabaseHas('users', [
            'email' => 'budi.santoso@lembangfresh.test',
            'role' => 'petani',
        ]);
    }

    public function test_cannot_register_with_existing_email(): void
    {
        User::factory()->create(['email' => 'existing@lembangfresh.test']);

        $response = $this->postJson('/api/auth/register', [
            'name' => 'Duplikat User',
            'email' => 'existing@lembangfresh.test',
            'password' => 'password123',
        ]);

        $response->assertStatus(409)
            ->assertJson(['message' => 'Email sudah terdaftar']);
    }

    public function test_can_login_and_receive_bearer_token(): void
    {
        $user = User::factory()->create([
            'email' => 'petani1@lembangfresh.test',
            'password' => bcrypt('password123'),
        ]);

        $response = $this->postJson('/api/auth/login', [
            'email' => 'petani1@lembangfresh.test',
            'password' => 'password123',
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('message', 'Login berhasil')
            ->assertJsonPath('token_type', 'Bearer')
            ->assertJsonStructure(['access_token', 'user']);
    }

    public function test_cannot_login_with_invalid_credentials(): void
    {
        User::factory()->create([
            'email' => 'petani1@lembangfresh.test',
            'password' => bcrypt('password123'),
        ]);

        $response = $this->postJson('/api/auth/login', [
            'email' => 'petani1@lembangfresh.test',
            'password' => 'wrongpassword',
        ]);

        $response->assertStatus(401)
            ->assertJson(['message' => 'Email atau password salah']);
    }

    public function test_cannot_access_protected_routes_without_token(): void
    {
        $response = $this->postJson('/api/harvests', [
            'commodity' => 'Tomat Beef Lembang',
            'quantity' => 100,
            'price_per_kg' => 15000,
            'grade' => 'A',
            'harvest_date' => now()->toDateString(),
            'ready_date' => now()->toDateString(),
        ]);

        $response->assertStatus(401);
    }

    public function test_can_get_authenticated_user_profile(): void
    {
        $user = User::factory()->create([
            'name' => 'Petani Lembang',
            'email' => 'petani@lembangfresh.test',
            'role' => 'petani',
        ]);

        $token = $user->createToken('api-token')->plainTextToken;

        $response = $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/auth/me');

        $response->assertStatus(200)
            ->assertJsonPath('email', 'petani@lembangfresh.test');
    }

    public function test_can_create_harvest_with_file_upload(): void
    {
        Storage::fake('local');

        $user = User::factory()->create(['role' => 'petani']);
        $token = $user->createToken('api-token')->plainTextToken;

        $file = UploadedFile::fake()->image('tomat_fresh.jpg');

        $response = $this->withHeader('Authorization', 'Bearer '.$token)
            ->post('/api/harvests', [
                'commodity' => 'Tomat Beef Lembang',
                'variety' => 'Super Premium',
                'quantity' => 150,
                'price_per_kg' => 18000,
                'grade' => 'A',
                'harvest_date' => now()->toDateString(),
                'ready_date' => now()->addDays(2)->toDateString(),
                'description' => 'Tomat panen segar kualitas ekspor',
                'file' => $file,
            ], ['Accept' => 'application/json']);

        $response->assertStatus(201)
            ->assertJsonPath('commodity', 'Tomat Beef Lembang')
            ->assertJsonPath('file_name', 'tomat_fresh.jpg')
            ->assertJsonStructure(['file_url']);

        $harvest = Harvest::first();
        $this->assertNotNull($harvest->photo_path);
        Storage::disk('local')->assertExists($harvest->photo_path);
    }

    public function test_validation_fails_with_422_on_invalid_data_and_file(): void
    {
        $user = User::factory()->create(['role' => 'petani']);
        $token = $user->createToken('api-token')->plainTextToken;

        $invalidFile = UploadedFile::fake()->create('script.ino', 100);

        $response = $this->withHeader('Authorization', 'Bearer '.$token)
            ->post('/api/harvests', [
                'commodity' => '',
                'quantity' => -10,
                'price_per_kg' => 50,
                'grade' => 'Z',
                'harvest_date' => 'invalid-date',
                'ready_date' => 'invalid-date',
                'file' => $invalidFile,
            ], ['Accept' => 'application/json']);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['commodity', 'quantity', 'price_per_kg', 'grade', 'harvest_date', 'ready_date', 'file']);
    }

    public function test_can_view_public_harvests_and_file(): void
    {
        Storage::fake('local');

        $user = User::factory()->create(['name' => 'Kang Asep']);
        $path = UploadedFile::fake()->image('wortel.png')->store('harvests', 'local');

        $harvest = Harvest::create([
            'farmer_id' => $user->id,
            'commodity' => 'Wortel Brastagi',
            'quantity' => 200,
            'price_per_kg' => 12000,
            'grade' => 'B',
            'marketing_channel' => Harvest::determineMarketingChannel('B'),
            'harvest_date' => now()->toDateString(),
            'ready_date' => now()->toDateString(),
            'photo_path' => $path,
            'file_name' => 'wortel.png',
        ]);

        $response = $this->getJson('/api/harvests');
        $response->assertStatus(200)
            ->assertJsonFragment(['commodity' => 'Wortel Brastagi']);

        $detail = $this->getJson('/api/harvests/'.$harvest->id);
        $detail->assertStatus(200)
            ->assertJsonPath('commodity', 'Wortel Brastagi');

        $fileResponse = $this->get('/api/harvests/'.$harvest->id.'/file');
        $fileResponse->assertStatus(200);

        $notFound = $this->getJson('/api/harvests/99999');
        $notFound->assertStatus(404);
    }

    public function test_non_owner_cannot_update_or_delete_harvest(): void
    {
        $owner = User::factory()->create();
        $otherUser = User::factory()->create();

        $harvest = Harvest::create([
            'farmer_id' => $owner->id,
            'commodity' => 'Paprika Merah',
            'quantity' => 80,
            'price_per_kg' => 35000,
            'grade' => 'A',
            'marketing_channel' => Harvest::determineMarketingChannel('A'),
            'harvest_date' => now()->toDateString(),
            'ready_date' => now()->toDateString(),
        ]);

        $otherToken = $otherUser->createToken('api-token')->plainTextToken;

        $updateAttempt = $this->withHeader('Authorization', 'Bearer '.$otherToken)
            ->putJson('/api/harvests/'.$harvest->id, [
                'commodity' => 'Paprika Diretas',
            ]);

        $updateAttempt->assertStatus(403)
            ->assertJson(['message' => 'Anda tidak memiliki izin untuk mengubah data panen ini']);

        $deleteAttempt = $this->withHeader('Authorization', 'Bearer '.$otherToken)
            ->deleteJson('/api/harvests/'.$harvest->id);

        $deleteAttempt->assertStatus(403);
    }

    public function test_owner_can_update_harvest_and_replace_file(): void
    {
        Storage::fake('local');

        $owner = User::factory()->create();
        $oldPath = UploadedFile::fake()->image('old_photo.jpg')->store('harvests', 'local');

        $harvest = Harvest::create([
            'farmer_id' => $owner->id,
            'commodity' => 'Brokoli Segar',
            'quantity' => 50,
            'price_per_kg' => 20000,
            'grade' => 'B',
            'marketing_channel' => Harvest::determineMarketingChannel('B'),
            'harvest_date' => now()->toDateString(),
            'ready_date' => now()->toDateString(),
            'photo_path' => $oldPath,
            'file_name' => 'old_photo.jpg',
        ]);

        $token = $owner->createToken('api-token')->plainTextToken;
        $newFile = UploadedFile::fake()->image('new_photo.png');

        $response = $this->withHeader('Authorization', 'Bearer '.$token)
            ->post('/api/harvests/'.$harvest->id, [
                '_method' => 'PATCH',
                'commodity' => 'Brokoli Organik Super',
                'quantity' => 90,
                'file' => $newFile,
            ], ['Accept' => 'application/json']);

        $response->assertStatus(200)
            ->assertJsonPath('commodity', 'Brokoli Organik Super')
            ->assertJsonPath('quantity', 90)
            ->assertJsonPath('file_name', 'new_photo.png');

        Storage::disk('local')->assertMissing($oldPath);
        $harvest->refresh();
        Storage::disk('local')->assertExists($harvest->photo_path);
    }

    public function test_owner_can_delete_harvest_and_its_file(): void
    {
        Storage::fake('local');

        $owner = User::factory()->create();
        $path = UploadedFile::fake()->image('delete_me.jpg')->store('harvests', 'local');

        $harvest = Harvest::create([
            'farmer_id' => $owner->id,
            'commodity' => 'Stroberi Ciwidey',
            'quantity' => 40,
            'price_per_kg' => 60000,
            'grade' => 'A',
            'marketing_channel' => Harvest::determineMarketingChannel('A'),
            'harvest_date' => now()->toDateString(),
            'ready_date' => now()->toDateString(),
            'photo_path' => $path,
            'file_name' => 'delete_me.jpg',
        ]);

        $token = $owner->createToken('api-token')->plainTextToken;

        $response = $this->withHeader('Authorization', 'Bearer '.$token)
            ->deleteJson('/api/harvests/'.$harvest->id);

        $response->assertStatus(200)
            ->assertJson(['message' => 'Data panen berhasil dihapus']);

        $this->assertDatabaseMissing('harvests', ['id' => $harvest->id]);
        Storage::disk('local')->assertMissing($path);
    }

    public function test_can_logout_and_revoke_token(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('api-token')->plainTextToken;

        $response = $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/auth/logout');

        $response->assertStatus(200)
            ->assertJson(['message' => 'Logout berhasil']);

        $this->assertDatabaseMissing('personal_access_tokens', [
            'tokenable_id' => $user->id,
        ]);

        $this->app['auth']->forgetGuards();

        $check = $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/auth/me');

        $check->assertStatus(401);
    }
}
